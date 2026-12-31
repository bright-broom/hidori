import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  decidedSlots,
  nextDecided,
  readAnswer,
  readPlan,
  tally,
  ties,
  unanswered,
  withDecided,
} from '../../src/lib/domain/plan';
import { isHoliday } from '../../src/lib/domain/holidays';
import { isOver, repeatDraft } from '../../src/lib/store';
import { reminderText } from '../../src/components/event/invitation';
import { loadI18n } from '../../src/i18n';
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

test('the usual deadline never falls after the first option', () => {
  const now = '2026-12-29';
  const usual = (...dates: string[]) =>
    time.usualDeadline(
      dates.map((date) => slot(date, date)),
      now,
    );
  assert.equal(usual(), '2027-01-05');
  assert.equal(usual('2027-02-01'), '2027-01-05');
  assert.equal(usual('2027-01-09', '2027-01-02'), '2027-01-01');
  assert.equal(usual('2026-12-30'), '2026-12-29');
  assert.equal(usual('2026-12-29'), '2026-12-29');
});
test('the end of a month continues into the next one', () => {
  const end = time.shownDays('2026-12', '2026-12-29');
  assert.deepEqual([end.blanks, end.days[0], end.days.at(-1)], [0, '2026-12-27', '2027-01-23']);
  assert.equal(time.shownDays('2026-12', '2026-12-10').days.length, 31);
  assert.equal(time.shownDays('2027-01', '2026-12-29').days.length, 31);
});
test('Japanese holidays include substitutes and days between holidays', () => {
  const year = (value: number) => {
    const days: string[] = [];
    for (let date = `${value}-01-01`; date.startsWith(`${value}`); date = time.addDays(date, 1))
      if (isHoliday(date)) days.push(date.slice(5));
    return days.join(' ');
  };
  // 内閣府の「国民の祝日」と同じ
  assert.equal(
    year(2026),
    '01-01 01-12 02-11 02-23 03-20 04-29 05-03 05-04 05-05 05-06 07-20 08-11 09-21 09-22 09-23 10-12 11-03 11-23',
  );
  assert.equal(
    year(2027),
    '01-01 01-11 02-11 02-23 03-21 03-22 04-29 05-03 05-04 05-05 07-19 08-11 09-20 09-23 10-11 11-03 11-23',
  );
});
test('only comments written knowing everyone sees them are marked as open', () => {
  assert.equal(readAnswer('1', { name: 'A', comment: 'x' })?.open, false);
  assert.equal(readAnswer('1', { name: 'A', comment: 'x', open: true })?.open, true);
});
test('a repeated schedule keeps the details but not the dates', () => {
  const plan = readPlan({
    title: '練習',
    memo: '体育館',
    minutes: 90,
    deadline: '2026-01-01',
    slots: [
      { id: 'a', date: '2026-01-10', time: '19:00' },
      { id: 'b', date: '2026-01-10', time: '13:00' },
      { id: 'c', date: '2026-01-17', time: '19:00' },
    ],
  });
  const next = repeatDraft(plan, '2026-12-29');
  assert.deepEqual(
    [next.title, next.memo, next.minutes, next.times, next.slots, next.deadline, next.ownDeadline],
    ['練習', '体育館', 90, ['13:00', '19:00'], [], '2027-01-05', false],
  );
  const open = repeatDraft({ ...plan, deadline: '' }, '2026-12-29');
  assert.deepEqual([open.deadline, open.ownDeadline], ['', true]);
});
test('a schedule is over after the decided day, or after its last option', () => {
  const event = { id: 'x', key: 'k', title: '', deadline: '', count: 0, seenAt: 0 };
  const over = (patch: object) => isOver({ ...event, ...patch }, '2026-12-29');
  assert.equal(over({ until: '2026-12-28' }), true);
  assert.equal(over({ until: '2026-12-29' }), false);
  assert.equal(over({ until: '2026-12-01', decided: slot('a', '2027-01-05') }), false);
  assert.equal(over({ until: '2027-01-05', decided: slot('a', '2026-12-28') }), true);
  assert.equal(over({}), false);
  assert.equal(time.lastDate([slot('a', '2026-12-01'), slot('b', '')]), '');
});

test('the reminder says how long is left and how many are missing', () => {
  const text = (deadline: string, expected = 0) =>
    reminderText(loadI18n('ja'), { title: '新年会', deadline, expected }, 5, '2026-12-29');
  const lines = (...parts: Parameters<typeof text>) => text(...parts).split('\n');
  assert.match(lines('2026-12-31')[0], /12\/31（木）が締め切りです（あと2日）/);
  assert.match(lines('2026-12-30')[0], /明日が締め切り/);
  assert.match(lines('2026-12-29')[0], /今日が締め切り/);
  assert.match(lines('')[0], /決めたい/);
  assert.equal(lines('2026-12-31').length, 2);
  assert.match(lines('2026-12-31', 8)[1], /あと3人/);
  assert.equal(lines('2026-12-31', 5).length, 2);
  for (const deadline of ['2026-12-31', '2026-12-30', '2026-12-29', ''])
    assert.doesNotMatch(
      reminderText(loadI18n('en'), { title: 'Dinner', deadline, expected: 6 }, 5, '2026-12-29'),
      /[{}]|1 more people/,
    );
});
test('the number of people is kept only when it makes sense', () => {
  const expected = (value: unknown) => readPlan({ ...plan, expected: value }).expected;
  assert.deepEqual([8, 0, -1, 2.5, 301, 'x', undefined].map(expected), [8, 0, 0, 0, 0, 0, 0]);
});

test('the organizer is notified the evening before, or at noon on the last day', () => {
  const at = (now: string) => time.noticeAt('2027-01-05', new Date(now));
  assert.deepEqual(at('2027-01-03T10:00:00'), {
    at: new Date('2027-01-04T19:00:00'),
    tomorrow: true,
  });
  assert.deepEqual(at('2027-01-04T20:00:00'), {
    at: new Date('2027-01-05T12:00:00'),
    tomorrow: false,
  });
  assert.equal(at('2027-01-05T13:00:00'), null);
  assert.equal(time.noticeAt('', new Date()), null);
});
test('a time range sets the length, and may cross midnight', () => {
  const ranged = { ...slot('r', '2027-01-08', '23:00'), end: '01:30' };
  const event = time.calendarEvent(plan, ranged);
  assert.equal(event.end! - event.start!, 150 * 60_000);
  assert.deepEqual(time.splitTime(time.joinTime(ranged)), { time: '23:00', end: '01:30' });
  const kept = (end: unknown) => readPlan({ ...plan, slots: [{ ...ranged, end }] }).slots[0].end;
  assert.equal(kept('01:30'), '01:30');
  for (const broken of ['23:00', '25:00', 1]) assert.equal(kept(broken), undefined);
});
test('several days can be decided, in order, and only among the options', () => {
  const [a, , c] = plan.slots;
  const chosen = withDecided(plan, [c, a]);
  assert.deepEqual([chosen.decided, chosen.also], ['a', ['c']]);
  assert.deepEqual(decidedSlots(chosen), [a, c]);
  assert.equal(nextDecided(chosen, '2027-01-08'), a);
  assert.equal(nextDecided(chosen, '2027-01-09'), c);
  assert.equal(nextDecided(chosen, '2027-02-01'), c);
  assert.equal(withDecided(plan, []).decided, '');
  assert.deepEqual(readPlan({ ...plan, decided: 'b', also: ['b', 'x', 1, 'c', 'c'] }).also, ['c']);
  assert.equal(readPlan({ ...plan, also: ['c'] }).also, undefined);
});
