import { addDays } from './time';

/*
 * 日本の祝日。今の祝日法の決まりから計算する（2099年まで）。
 * 法律が変わったり、臨時の祝日ができたりしたときは、ここを直す。
 */
const FIXED = '01-01 02-11 02-23 04-29 05-03 05-04 05-05 08-11 11-03 11-23'.split(' ');
/** 第何月曜か */
const MONDAYS: Readonly<Record<string, number>> = { '01': 2, '07': 3, '09': 3, '10': 2 };

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
/** 春分・秋分の日にち */
const equinox = (year: number, base: number) =>
  Math.floor(base + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));

function named(date: string): boolean {
  const [year, month, day] = date.split('-');
  if (FIXED.includes(`${month}-${day}`)) return true;
  if (weekday(date) === 1 && MONDAYS[month] === Math.ceil(Number(day) / 7)) return true;
  if (month === '03') return Number(day) === equinox(Number(year), 20.8431);
  return month === '09' && Number(day) === equinox(Number(year), 23.2488);
}
export function isHoliday(date: string): boolean {
  if (named(date)) return true;
  // 祝日に挟まれた日
  if (weekday(date) !== 0 && named(addDays(date, -1)) && named(addDays(date, 1))) return true;
  // 振替休日：日曜の祝日から、祝日が続いたあとの最初の日
  let before = addDays(date, -1);
  while (named(before)) {
    if (weekday(before) === 0) return true;
    before = addDays(before, -1);
  }
  return false;
}
