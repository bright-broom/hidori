import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adminSecret, newId, newSecret, open, seal } from '../../src/lib/crypto';

test('sealed data opens only with the same key and purpose', async () => {
  const key = newSecret();
  const text = await seal(key, 'event:a', { title: '新年会 🎍' });
  assert.match(text, /^[A-Za-z0-9_-]+$/);
  assert.ok(!Buffer.from(text, 'base64url').toString().includes('新年会'));
  assert.deepEqual(await open(key, 'event:a', text), { title: '新年会 🎍' });
  await assert.rejects(open(newSecret(), 'event:a', text));
  await assert.rejects(open(key, 'event:b', text), 'a record cannot be moved to another event');
  assert.notEqual(text, await seal(key, 'event:a', { title: '新年会 🎍' }));
});
test('ids and secrets have the length the server expects', () => {
  assert.equal(newId().length, 12);
  assert.equal(newSecret().length, 22);
});
test('the organizer key is stable and differs from its token', async () => {
  const token = newSecret();
  assert.equal(await adminSecret(token), await adminSecret(token));
  assert.notEqual(await adminSecret(token), token);
});
