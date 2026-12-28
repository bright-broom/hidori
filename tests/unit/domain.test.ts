import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readAnswer, readPlan, tally, ties, unanswered } from '../../src/lib/domain/plan';
import * as time from '../../src/lib/domain/time';
import type { Answer, Mark, Plan } from '../../src/lib/domain/types';

const slot = (id: string, date: string, at = '19:00') => ({ id, date, time: at, text: '' });
const plan: Plan = {
  title: '新年会',
  memo: '',
  deadline: '2027-01-03',
  minutes: 120,
  zone: 'Asia/Tokyo',
  decided: '',
  slots: [slot('a', '2027-01-08'), slot('b', '2027-01-09'), slot('c', '2027-01-16')],
};
const answer = (id: string, ...marks: (Mark | undefined)[]): Answer => ({
  id,
  name: id,
  comment: '',
  marks: Object.fromEntries(
    marks.flatMap((mark, index) => (mark === undefined ? [] : [['abc'[index], mark]])),
  ),
});

test('ranks by who can come, and lowers days a required person cannot make', () => {
  const answers = [answer('x', 2, 0, 1), answer('y', 1, 2, 2), answer('z', 0, 2, 2)];
  assert.deepEqual(
    tally(plan, answers, new Set()).map(({ slot: { id } }) => id),
    ['c', 'b', 'a'],
  );
  assert.deepEqual(
    tally(plan, answers, new Set(['x'])).map(({ slot: { id } }) => id),
    ['c', 'a', 'b'],
  );
  assert.equal(ties(tally(plan, [answer('x', 2, 2, 0)], new Set())), 2);
});
test('an added day stays unanswered until people answer it', () => {
  const partial = answer('x', 2, 2);
  assert.equal(unanswered(plan, partial), 1);
  assert.equal(
    tally(plan, [partial], new Set()).find(({ slot: { id } }) => id === 'c')?.pending.length,
    1,
  );
});
test('broken or hostile data never reaches the screen', () => {
  assert.throws(() => readPlan(null));
  assert.throws(() => readPlan({ title: 'x', slots: [] }));
  const read = readPlan({
    title: 'x'.repeat(999),
    zone: 'Nowhere/None',
    minutes: 'many',
    deadline: '2027-02-31',
    decided: 'gone',
    slots: [
      slot('a', '2027-02-31'),
      slot('b', '2027-01-09', '25:00'),
      slot('b', '2027-01-10'),
      { id: 'c', text: '2月' },
    ],
  });
  assert.equal(read.title.length, 60);
  assert.deepEqual(
    [read.zone, read.minutes, read.deadline, read.decided],
    ['Asia/Tokyo', 120, '', ''],
  );
  assert.deepEqual(
    read.slots.map(({ id, time: at }) => [id, at]),
    [
      ['b', ''],
      ['c', ''],
    ],
  );
  assert.equal(readAnswer('1', { name: '  ' }), null);
  assert.deepEqual(readAnswer('1', { name: 'A', marks: { a: 2, b: 9, c: '1' } })?.marks, { a: 2 });
});
test('times follow the time zone, including daylight saving', () => {
  assert.equal(
    new Date(time.instant('2027-01-16', '19:00', 'Asia/Tokyo')).toISOString(),
    '2027-01-16T10:00:00.000Z',
  );
  assert.equal(
    new Date(time.instant('2027-07-01', '09:00', 'America/New_York')).toISOString(),
    '2027-07-01T13:00:00.000Z',
  );
  assert.equal(
    new Date(time.instant('2027-12-01', '09:00', 'America/New_York')).toISOString(),
    '2027-12-01T14:00:00.000Z',
  );
  assert.equal(new Date(time.deadlineAt(plan)!).toISOString(), '2027-01-03T15:00:00.000Z');
  assert.equal(time.endTime('23:00', 120), '01:00');
});
test('months line up with the first day of the week', () => {
  const january = time.monthDays('2027-01', 0);
  assert.equal(january.blanks, 5);
  assert.equal(january.days.length, 31);
  assert.equal(time.monthDays('2027-01', 1).blanks, 4);
  assert.equal(time.addMonths('2026-12', 1), '2027-01');
});
test('calendar entries keep the right moment and escape text', () => {
  assert.match(
    time.googleCalendarUrl(plan, plan.slots[2]),
    /dates=20270116T100000Z%2F20270116T120000Z/,
  );
  const file = time.calendarFile(
    { ...plan, title: 'A;B,C', memo: `1\n2${'あ'.repeat(60)}` },
    { ...plan.slots[2], time: '' },
    'id',
  );
  assert.match(file, /DTSTART;VALUE=DATE:20270116\r\nDTEND;VALUE=DATE:20270117/);
  assert.match(file, /SUMMARY:A\\;B\\,C/);
  assert.match(file, /DESCRIPTION:1\\n2/);
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
});

test('a time that has already passed today is not offered, an all-day option still is', () => {
  const at = Date.parse('2026-12-28T13:15:00Z'); // 東京の 22:15
  const past = (date: string, clock: string) => time.isPast(date, clock, 'Asia/Tokyo', at);
  assert.equal(past('2026-12-28', '19:00'), true);
  assert.equal(past('2026-12-28', '22:15'), true);
  assert.equal(past('2026-12-28', '23:00'), false);
  assert.equal(past('2026-12-28', ''), false);
  assert.equal(past('2026-12-27', ''), true);
  assert.equal(past('2026-12-29', '13:00'), false);
});
