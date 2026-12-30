import test from 'node:test';
import assert from 'node:assert';
import { handoffRequest } from './speed.js';

test('accepts only Vapi control URLs and valid voice settings', () => {
  const ok = { controlUrl: 'https://x.vapi.ai/abc/control', voice: 'sarah', speed: 0.8 };
  assert.equal(handoffRequest(ok).body.destination.assistantOverrides.voice.speed, 0.8);
  for (const bad of [{ controlUrl: 'https://evil.com/control' }, { controlUrl: 'https://vapi.ai.evil.com/control' }, { speed: 2 }, { voice: 'x' }])
    assert.equal(handoffRequest({ ...ok, ...bad }), null);
});
