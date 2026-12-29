import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aboutText } from '../../src/i18n/about';
import { en } from '../../src/i18n/messages/en';
import { ja } from '../../src/i18n/messages/ja';
import { occasionShared, occasionText } from '../../src/i18n/occasions';
import { storeText } from '../../src/i18n/store';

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
  assert.deepEqual(shape(occasionShared.en), shape(occasionShared.ja));
  assert.deepEqual(Object.keys(occasionText.en), Object.keys(occasionText.ja));
  for (const [path] of shape(ja)) assert.ok(path);
});
test('no message is empty', () => {
  for (const messages of [ja, en]) assert.ok(!/""/.test(JSON.stringify(messages)));
});
test('store texts fit the limits of each store', () => {
  for (const { name, subtitle, short, keywords, description } of Object.values(storeText)) {
    assert.ok(name.length <= 30 && subtitle.length <= 30, `${name} / ${subtitle}`);
    assert.ok(short.length <= 80, `${short.length}`);
    assert.ok(keywords.join(',').length <= 100, `${keywords.join(',').length}`);
    assert.ok(description.length <= 4000);
    // App Store は名前・サブタイトル・キーワードを合わせて探すので、同じ語を重ねない
    for (const word of keywords)
      assert.ok(!`${name} ${subtitle}`.toLowerCase().includes(word), `${word} is repeated`);
  }
});
