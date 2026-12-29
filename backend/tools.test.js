import test from 'node:test';
import assert from 'node:assert';
import { createTools } from './tools.js';
import { seedOrders } from './orders.js';

const setup = () => {
  const db = structuredClone(seedOrders);
  const find = async id => db.find(x => x.orderId === id);
  return createTools({ find, saveHandoff: async () => {}, cancelIfProcessing: async id => {
    const x = await find(id);
    if (x.status !== 'Processing') return null;
    x.status = 'Cancelled'; return x;
  } });
};

test('wrong digits reveal nothing', async () => {
  const r = await setup().get_order_details('c', { orderId: 'ORD-103', phoneLast4: '0000' });
  assert.equal(r.ok, false); assert.equal(r.order, undefined);
});
test('cancel needs verification and a yes, then sticks', async () => {
  const t = setup(), a = { orderId: 'ORD-103', phoneLast4: '1177' };
  assert.equal((await t.cancel_order('c', { ...a, confirmed: true })).error, 'NOT_VERIFIED');
  await t.get_order_details('c', a);
  assert.equal((await t.cancel_order('c', a)).error, 'NOT_CONFIRMED');
  assert.equal((await t.cancel_order('c', { ...a, confirmed: true })).ok, true);
  assert.equal((await t.get_order_details('c', a)).order.status, 'Cancelled');
});
test('shipped orders are refused', async () => {
  const t = setup();
  await t.get_order_details('c', { orderId: '105', phoneLast4: '7345' });
  assert.equal((await t.cancel_order('c', { orderId: '105', confirmed: true })).error, 'NOT_CANCELLABLE');
});
