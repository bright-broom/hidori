import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aboutText } from '../../src/i18n/about';
import { en } from '../../src/i18n/messages/en';
import { ja } from '../../src/i18n/messages/ja';

/** 複数形の形（one / other）は言語ごとに違ってよいので、差し込む語だけを比べる */
function shape(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string')
    return [[path, [...new Set(value.match(/\{\w+\}/g))].sort().join()]];
  const entries = Object.entries(value as object);
  if (entries.some(([key]) => key === 'other'))
    return shape((value as { other: string }).other, path);
  return entries.flatMap(([key, item]) => shape(item, `${path}.${key}`));
}
test('every language has the same messages and placeholders', () => {
  assert.deepEqual(shape(en), shape(ja));
  assert.deepEqual(shape(aboutText.en), shape(aboutText.ja));
  for (const [path] of shape(ja)) assert.ok(path);
});
test('no message is empty', () => {
  for (const messages of [ja, en]) assert.ok(!/""/.test(JSON.stringify(messages)));
});
