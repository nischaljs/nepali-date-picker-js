import { estimateBsYear, gregorianDay, gregorianParts, projectedStart } from './arithmetic.js';

const verified = new Map([
  [2081n, [[2024n,4,13], [31,32,31,32,31,30,30,30,29,30,29,31]]],
  [2082n, [[2025n,4,14], [31,31,32,31,31,31,30,29,30,29,30,30]]],
  [2083n, [[2026n,4,14], [31,31,32,31,31,31,30,29,30,29,30,30]]]
]);

export function formatYear(year) {
  return (year < 0n ? '-' : '') + String(year < 0n ? -year : year).padStart(4,'0');
}
function format(year, month, day) {
  return [formatYear(year),String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
}
function calculateStart(year, month) {
  const row = verified.get(year);
  if (row) return gregorianDay(...row[0]) + BigInt(row[1].slice(0,month-1).reduce((sum,n)=>sum+n,0));
  // The end of a verified interval fixes the next boundary as well.
  if (year === 2084n && month === 1) return gregorianDay(2027n,4,14);
  return projectedStart(year,month);
}
// Browsing a month revisits the same boundaries for every calendar cell.
const recentYears = new Map();
function start(year, month) {
  let starts = recentYears.get(year);
  if (!starts) {
    if (recentYears.size >= 8) recentYears.delete(recentYears.keys().next().value);
    starts = [];
    recentYears.set(year, starts);
  }
  return starts[month] ??= calculateStart(year, month);
}
function result(year,month,day,ordinal) {
  return {
    bs: format(year,month,day),
    ad: format(...gregorianParts(ordinal)),
    accuracy: verified.has(year) ? 'verified' : 'projected'
  };
}
export function convertDate(input, calendar) {
  if (calendar !== 'bs' && calendar !== 'ad') throw new TypeError('Choose bs or ad.');
  if (typeof input !== 'string') throw new TypeError('Expected a date string.');
  const normalized = input.trim().replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966);
  const match = /^(-?\d{4,})-(\d{2})-(\d{2})$/.exec(normalized);
  if (!match) throw new RangeError('Enter YYYY-MM-DD (four or more year digits).');
  let year = BigInt(match[1]);
  const month = Number(match[2]), day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) throw new RangeError('Invalid date.');
  if (calendar === 'bs') {
    const first = start(year,month);
    const next = month === 12 ? start(year+1n,1) : start(year,month+1);
    if (BigInt(day) > next-first) throw new RangeError('Invalid BS date.');
    return result(year,month,day,first+BigInt(day-1));
  }
  const ordinal = gregorianDay(year,month,day);
  if (gregorianParts(ordinal)[1] !== month) throw new RangeError('Invalid AD date.');
  year = estimateBsYear(ordinal);
  if (ordinal < start(year,1)) year--;
  else if (ordinal >= start(year+1n,1)) year++;
  for (let m=12; m>=1; m--) {
    const first = start(year,m);
    if (ordinal >= first) return result(year,m,Number(ordinal-first)+1,ordinal);
  }
  throw new Error('Inconsistent solar year boundaries.');
}

export function weekdayOf(ad) {
  const [,y,m,d] = /^(-?\d+)-(\d\d)-(\d\d)$/.exec(ad);
  const weekday = (gregorianDay(BigInt(y),Number(m),Number(d))+4n)%7n;
  return Number((weekday+7n)%7n);
}
