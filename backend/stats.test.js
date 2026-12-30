import test from 'node:test';
import assert from 'node:assert';
import { buildStats } from './stats.js';

test('counts, share and follow-ups', () => {
  const call = (callId, resolution_status, customer_intent) => ({ callId, record: { resolution_status, customer_intent } });
  const s = buildStats([call('1', 'RESOLVED', 'ORDER_STATUS'), call('2', 'ESCALATED', 'DAMAGED_PRODUCT'), call('3', 'RESOLVED', 'ORDER_STATUS')]);
  assert.deepEqual([s.total, s.resolvedShare, s.topReasons[0], s.followUps.length], [3, 67, ['ORDER_STATUS', 2], 1]);
  assert.equal(buildStats([]).resolvedShare, 0);
});
