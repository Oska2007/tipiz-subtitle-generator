const TIME_ZONE = 'Asia/Colombo';
const PEAK_WINDOWS = [
  { start: 6 * 60 + 30, end: 9 * 60 + 30, endLabel: '09:30' },
  { start: 11 * 60 + 30, end: 15 * 60 + 30, endLabel: '15:30' },
];

// Mainland China nationwide holiday breaks from the published 2026 and 2027
// State Council schedules. Weekends remain off-peak even when designated
// as make-up workdays, matching DeepSeek's published Monday-Friday rule.
const HOLIDAY_RANGES = [
  ['2026-01-01', '2026-01-03'],
  ['2026-02-15', '2026-02-23'],
  ['2026-04-04', '2026-04-06'],
  ['2026-05-01', '2026-05-05'],
  ['2026-06-19', '2026-06-21'],
  ['2026-09-25', '2026-09-27'],
  ['2026-10-01', '2026-10-07'],
  ['2027-01-01', '2027-01-03'],
  ['2027-02-05', '2027-02-13'],
  ['2027-04-03', '2027-04-05'],
  ['2027-05-01', '2027-05-05'],
  ['2027-06-09', '2027-06-09'],
  ['2027-09-15', '2027-09-15'],
  ['2027-10-01', '2027-10-07'],
];

function getColomboParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
    weekday: new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day))).getUTCDay(),
    dateKey: `${values.year}-${values.month}-${values.day}`,
  };
}

function isChinaPublicHoliday(dateKey) {
  return HOLIDAY_RANGES.some(([start, end]) => dateKey >= start && dateKey <= end);
}

function getPricingStatus(parts) {
  const minuteOfDay = parts.hour * 60 + parts.minute;
  const weekend = parts.weekday === 0 || parts.weekday === 6;
  const holiday = isChinaPublicHoliday(parts.dateKey);
  const peakWindow = !weekend && !holiday
    ? PEAK_WINDOWS.find((window) => minuteOfDay >= window.start && minuteOfDay < window.end)
    : null;

  if (peakWindow) {
    return {
      peak: true,
      detail: `Peak pricing is active now. The current window ends at ${peakWindow.endLabel} Sri Lanka time.`,
      reason: 'Weekday peak window',
    };
  }
  if (holiday) {
    return {
      peak: false,
      detail: 'Chinese public holiday — DeepSeek pricing is off-peak all day.',
      reason: 'Chinese public holiday',
    };
  }
  if (weekend) {
    return {
      peak: false,
      detail: 'Weekend — DeepSeek pricing is off-peak all day.',
      reason: 'Weekend',
    };
  }
  if (minuteOfDay < PEAK_WINDOWS[0].start) {
    return {
      peak: false,
      detail: 'Off-peak pricing is active. The next peak window starts at 06:30 Sri Lanka time.',
      reason: 'Before morning peak',
    };
  }
  if (minuteOfDay >= PEAK_WINDOWS[0].end && minuteOfDay < PEAK_WINDOWS[1].start) {
    return {
      peak: false,
      detail: 'Off-peak pricing is active between the two weekday peak windows.',
      reason: 'Between peak windows',
    };
  }
  return {
    peak: false,
    detail: 'Off-peak pricing is active. Both weekday peak windows have ended for today.',
    reason: 'Outside peak windows',
  };
}

export function initPricingStatus() {
  const stateEl = document.querySelector('#pricing-state');
  const detailEl = document.querySelector('#pricing-description');
  const clockEl = document.querySelector('#sl-clock');
  const dateEl = document.querySelector('#sl-date');
  const reasonEl = document.querySelector('#pricing-reason');
  if (!stateEl || !detailEl || !clockEl || !dateEl || !reasonEl) return;

  const clockFormat = new Intl.DateTimeFormat('en-LK', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  const dateFormat = new Intl.DateTimeFormat('en-LK', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const update = () => {
    const now = new Date();
    const parts = getColomboParts(now);
    const status = getPricingStatus(parts);

    stateEl.textContent = status.peak ? 'PEAK PRICING NOW' : 'OFF-PEAK PRICING NOW';
    stateEl.classList.toggle('peak', status.peak);
    stateEl.classList.toggle('offpeak', !status.peak);
    detailEl.textContent = status.detail;
    reasonEl.textContent = status.reason;
    clockEl.textContent = clockFormat.format(now);
    dateEl.textContent = dateFormat.format(now);
  };

  update();
  window.setInterval(update, 1000);
}
