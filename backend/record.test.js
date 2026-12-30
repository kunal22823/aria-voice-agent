import test from 'node:test';
import assert from 'node:assert';
import { buildRecord } from './record.js';

test('cancellation is recorded from the tool log', () => {
  const r = buildRecord([{ role: 'user', text: 'mera order cancel karna hai' }],
    [{ name: 'get_order_details', ok: true, orderId: 'ORD-103' }, { name: 'cancel_order', ok: true, orderId: 'ORD-103' }]);
  assert.deepEqual([r.customer_intent, r.order_id, r.customer_verified, r.resolution_status, r.language],
    ['CANCEL_ORDER', 'ORD-103', true, 'RESOLVED', 'Hinglish']);
});
test('failed verification is unresolved', () => {
  const r = buildRecord([{ role: 'user', text: 'where is my order' }], [{ name: 'get_order_details', ok: false }]);
  assert.equal(r.resolution_status, 'UNRESOLVED');
  assert.equal(r.customer_verified, false);
});

test('damage without a handoff is flagged', () => {
  const r = buildRecord([{ role: 'user', text: 'थोड़ा damage है' }], [{ name: 'get_order_details', ok: true, orderId: 'ORD-104' }]);
  assert.deepEqual([r.customer_intent, r.resolution_status, r.customer_sentiment], ['DAMAGED_PRODUCT', 'UNRESOLVED', 'NEGATIVE']);
});
