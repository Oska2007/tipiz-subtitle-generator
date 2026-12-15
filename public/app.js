import { parseSubtitle, translateCueRecords, assembleSubtitle } from './modules/subtitle.js';
import { translateBatch, BATCH_SIZE } from './modules/openai.js';
import { buildPreviousContext } from './modules/context.js';
import glossary from './modules/glossary.json' with { type: 'json' };

const input = document.querySelector('#files');
const drop = document.querySelector('#drop');
const start = document.querySelector('#start');
const selection = document.querySelector('#selection');
const jobsEl = document.querySelector('#jobs');
const countEl = document.querySelector('#count');
const toast = document.querySelector('#toast');

let selected = [];
let jobs = [];
let queue = [];
let running = false;

// Cost-conscious defaults: one request at a time and only a short rolling
// context from the same file. No full chat transcript is resent between batches.
const BATCH = BATCH_SIZE;
const CONTEXT = 5;

function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove('show'), 3500);
}

function formatBytes(bytes) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function choose(files) {
  const list = [...files];
  if (list.some((file) => !/\.(srt|vtt)$/i.test(file.name))) {
    notify('Only SRT and VTT files are supported.');
    return;
  }
  if (list.length > 50) {
    notify('Maximum 50 files per selection.');
    return;
  }
  if (list.reduce((total, file) => total + file.size, 0) > 50 * 1024 * 1024) {
    notify('Total selected files must be under 50 MB.');
    return;
  }
  selected = list;
  const totalSize = list.reduce((total, file) => total + file.size, 0);
  selection.textContent = `${list.length} files · ${formatBytes(totalSize)}`;
  start.disabled = !list.length;
}

input.addEventListener('change', () => choose(input.files));
drop.addEventListener('dragover', (event) => {
  event.preventDefault();
  drop.classList.add('hover');
});
drop.addEventListener('dragleave', () => drop.classList.remove('hover'));
drop.addEventListener('drop', (event) => {
  event.preventDefault();
  drop.classList.remove('hover');
  choose(event.dataTransfer.files);
});

start.addEventListener('click', () => {
  for (const file of selected) {
    const job = {
      id: crypto.randomUUID(),
      file,
      name: file.name,
      status: 'Queued',
      progress: 0,
      done: 0,
      total: 0,
      controller: null,
      session: null,
      result: null,
      partial: false,
      translatedCount: 0,
      error: null,
    };
    jobs.push(job);
    queue.push(job);
  }

  selected = [];
  input.value = '';
  selection.textContent = 'Jobs added to queue';
  start.disabled = true;
  render();
  runQueue();
});

function render() {
  countEl.textContent = jobs.length;
  jobsEl.replaceChildren();

  if (!jobs.length) {
    jobsEl.innerHTML = '<div class="empty">Your translation jobs will appear here.</div>';
    return;
  }

  for (const job of jobs) {
    const article = document.createElement('article');
    article.className = 'job';

    const top = document.createElement('div');
    top.className = 'jobtop';
    const title = document.createElement('strong');
    title.textContent = job.name;
    const status = document.createElement('span');
    status.className = 'status';
    status.textContent = job.status;
    top.append(title, status);

    const meta = document.createElement('div');
    meta.className = 'jobmeta';
    meta.textContent = job.total
      ? `${job.done}/${job.total} cues · ${Math.round(job.progress)}% · ${job.detail || ''}`
      : (job.status === 'Queued' ? 'Waiting in queue' : 'Reading subtitle file…');

    const bar = document.createElement('div');
    bar.className = 'bar';
    const fill = document.createElement('i');
    fill.style.width = `${job.progress}%`;
    bar.append(fill);

    const actions = document.createElement('div');
    actions.className = 'jobactions';

    if (job.status === 'Queued' || job.status === 'Translating') {
      const button = document.createElement('button');
      button.className = 'danger';
      button.textContent = 'Cancel';
      button.onclick = () => cancel(job);
      actions.append(button);
    }

    if (job.result) {
      const button = document.createElement('button');
      button.textContent = job.partial ? 'Download partial' : 'Download';
      button.onclick = () => download(job);
      actions.append(button);
    }

    if (['Completed', 'Completed with errors', 'Cancelled', 'Failed'].includes(job.status)) {
      const button = document.createElement('button');
      button.className = 'secondary';
      button.textContent = 'Remove';
      button.onclick = () => remove(job);
      actions.append(button);
    }

    article.append(top, meta, bar);
    if (job.error) {
      const error = document.createElement('pre');
      error.className = 'joberror';
      error.textContent = job.error;
      article.append(error);
    }
    article.append(actions);
    jobsEl.append(article);
  }
}

// Clear data owned by this browser job. The finished result is deliberately
// kept separately so the user can download it after the temporary session ends.
function clearTemporaryJobData(job) {
  if (!job) return;
  if (job.session?.output instanceof Map) job.session.output.clear();
  if (Array.isArray(job.session?.records)) {
    job.session.records.fill(null);
    job.session.records.length = 0;
  }
  job.session = null;
  job.file = null;
}

function cancel(job) {
  if (job.status === 'Queued') {
    queue = queue.filter((item) => item !== job);
    job.status = 'Cancelled';
    clearTemporaryJobData(job);
    job.detail = 'Temporary context cleared';
  } else if (job.status === 'Translating') {
    job.controller?.abort();
    job.status = 'Cancelling';
  }
  render();
}

function remove(job) {
  if (job.status === 'Translating' || job.status === 'Queued' || job.status === 'Cancelling') {
    return notify('Cancel the job before removing it.');
  }
  clearTemporaryJobData(job);
  job.result = null;
  jobs = jobs.filter((item) => item !== job);
  render();
}

document.querySelector('#clearDone').onclick = () => {
  const retained = [];
  for (const job of jobs) {
    if (['Completed', 'Completed with errors', 'Cancelled', 'Failed'].includes(job.status)) {
      clearTemporaryJobData(job);
      job.result = null;
    } else {
      retained.push(job);
    }
  }
  jobs = retained;
  render();
};

function download(job) {
  if (!job.result) return;
  const blob = new Blob([job.result], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = job.name.replace(/\.(srt|vtt)$/i, '_si.$1');
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function runQueue() {
  if (running) return;
  running = true;
  while (queue.length) {
    const job = queue.shift();
    if (job.status !== 'Queued') continue;
    await processJob(job);
  }
  running = false;
}

async function translateBatchAdaptive(batch, before, after, glossaryData, signal) {
  try {
    return await translateBatch(batch, before, after, glossaryData, signal);
  } catch (error) {
    // If a 30-cue response exceeds the provider/output limit, retry as two
    // 15-cue requests. This is exceptional; normal translation remains one call.
    if (batch.length <= 15 || error?.status !== 413) throw error;

    const midpoint = Math.ceil(batch.length / 2);
    const firstHalf = batch.slice(0, midpoint);
    const secondHalf = batch.slice(midpoint);

    const firstResult = await translateBatch(firstHalf, before, secondHalf.slice(0, CONTEXT).map((record) => ({
      id: record.id,
      text: record.original,
    })), glossaryData, signal);

    const translatedContext = firstHalf.map((record) => {
      const translated = firstResult.find((item) => String(item.id) === String(record.id));
      return {
        id: String(record.id),
        text: record.original,
        ...(translated && !translated.failed ? { translation: translated.text } : {}),
      };
    });

    const secondBefore = [...before, ...translatedContext].slice(-CONTEXT);
    let secondResult;
    try {
      secondResult = await translateBatch(secondHalf, secondBefore, after, glossaryData, signal);
    } catch (secondError) {
      // Do not throw away the successfully translated first half if the
      // smaller follow-up request loses its network connection.
      if (signal?.aborted || secondError?.name === 'AbortError') throw secondError;
      secondResult = secondHalf.map((record) => ({
        id: record.id,
        text: record.original,
        failed: true,
        error: secondError?.message || 'The smaller retry batch failed.',
      }));
    }
    return [...firstResult, ...secondResult];
  }
}

async function processJob(job) {
  let sourceText = null;
  let parsed = null;
  let records = [];
  let session = null;

  job.status = 'Translating';
  job.controller = new AbortController();
  session = { output: new Map(), records, contextCueCount: CONTEXT, successfulCount: 0 };
  job.session = session;
  render();

  try {
    sourceText = await job.file.text();
    parsed = parseSubtitle(sourceText);
    records = translateCueRecords(parsed);
    session.records = records;
    job.total = records.length;

    if (!records.length) throw new Error('No subtitle dialogue cues were found in this file.');

    const batches = Math.ceil(records.length / BATCH);
    job.detail = `Preparing ${batches} batches`;
    render();

    for (let index = 0; index < records.length; index += BATCH) {
      if (job.controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError');

      const batch = records.slice(index, index + BATCH);
      const batchNumber = Math.floor(index / BATCH) + 1;
      job.detail = `Sending batch ${batchNumber}/${batches} to GPT-6 Luna · please wait`;
      render();

      // Every batch belongs to this file's isolated, temporary context.
      // Keep a short five-cue rolling window so references and character voice survive batch boundaries.
      const before = buildPreviousContext(records, session.output, index, session.contextCueCount);
      const after = records
        .slice(index + BATCH, index + BATCH + CONTEXT)
        .map((record) => ({ id: record.id, text: record.original }));

      const translated = await translateBatchAdaptive(
        batch,
        before,
        after,
        glossary,
        job.controller.signal,
      );

      for (const item of translated) {
        session.output.set(item.id, item.text);
        if (!item.failed) {
          session.successfulCount = (session.successfulCount || 0) + 1;
          job.translatedCount = (job.translatedCount || 0) + 1;
        }
        if (item.failed) {
          job.error = (job.error ? `${job.error}\n` : '') + `Cue ${item.id}: ${item.error}`;
        }
      }

      job.done = Math.min(index + BATCH, records.length);
      job.progress = (job.done / job.total) * 100;
      job.detail = `Batch ${batchNumber}/${batches} completed`;
      render();
    }

    job.result = assembleSubtitle(parsed, session.output);
    job.partial = Boolean(job.error);
    job.status = job.error ? 'Completed with errors' : 'Completed';
  } catch (error) {
    job.status = error?.name === 'AbortError' ? 'Cancelled' : 'Failed';
    const stopMessage = error?.message || String(error);
    job.error = job.error ? `${job.error}\n${stopMessage}` : stopMessage;
    job.detail = 'Job stopped';
    job.result = null;
    job.partial = false;

    // Keep completed batches downloadable. Cues not yet translated stay in
    // English, while assembleSubtitle preserves their original timestamps,
    // cue numbers, blank lines and SRT/VTT formatting.
    if (parsed && Array.isArray(records) && records.length && session?.output instanceof Map && session.output.size && session.successfulCount > 0) {
      try {
        const partialTranslations = new Map();
        for (const record of records) {
          const saved = session.output.get(record.id);
          partialTranslations.set(
            record.id,
            typeof saved === 'string' && saved.trim() ? saved : record.original,
          );
        }
        job.result = assembleSubtitle(parsed, partialTranslations);
        job.partial = true;
        job.detail = `Partial result available: ${job.done}/${job.total} cues completed`;
        job.error += ` A partial subtitle is available to download; ${job.translatedCount || 0}/${job.total} cues were translated and unfinished cues remain in the original language.`;
      } catch {
        job.result = null;
        job.partial = false;
      }
    }
  } finally {
    // Explicitly drop the uploaded source, parsed cues and per-file context as
    // soon as the job stops. Only the translated result remains for download.
    if (session?.output instanceof Map) session.output.clear();
    if (records) {
      records.fill(null);
      records.length = 0;
    }
    sourceText = null;
    parsed = null;
    records = null;
    session = null;
    clearTemporaryJobData(job);
    job.controller = null;
    job.detail = job.partial && job.result
      ? `Partial subtitle ready: ${job.translatedCount || 0}/${job.total} cues translated`
      : 'Temporary per-file chat context cleared';
    render();
  }
}

render();

