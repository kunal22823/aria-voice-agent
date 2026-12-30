
import test from 'node:test';
import assert from 'node:assert/strict';

import { createTools } from './tools.js';

function createMockStore() {
  const orders = new Map([
    ['ORD-101', {
      orderId: 'ORD-101',
      customerName: 'Priya Sharma',
      phoneLast4: '4321',
      status: 'Out for Delivery'
    }],
    ['ORD-103', {
      orderId: 'ORD-103',
      customerName: 'Ananya Patel',
      phoneLast4: '1177',
      status: 'Processing'
    }],
    ['ORD-105', {
      orderId: 'ORD-105',
      customerName: 'Sneha Iyer',
      phoneLast4: '7345',
      status: 'Shipped'
    }]
  ]);

  return {
    orders,

    async find(id) {
      return orders.get(id) ?? null;
    },

    async cancelIfProcessing(id) {
      const order = orders.get(id);

      if (!order || order.status !== 'Processing') {
        return null;
      }

      order.status = 'Cancelled';

      return { ...order };
    },

    async saveHandoff(data) {
      return data;
    }
  };
}

test('verifies an order using Hindi digits', async () => {
  const store = createMockStore();
  const tools = createTools(store);

  const result = await tools.get_order_details('call-1', {
    orderId: 'एक शून्य एक',
    phoneLast4: 'चार तीन दो एक'
  });

  assert.equal(result.ok, true);
  assert.equal(result.order.orderId, 'ORD-101');
  assert.equal(result.order.phoneLast4, undefined);
});

test('rejects incorrect phone digits', async () => {
  const tools = createTools(createMockStore());

  const result = await tools.get_order_details('call-2', {
    orderId: '101',
    phoneLast4: '9999'
  });

  assert.equal(result.ok, false);
  assert.equal(result.error, 'NOT_VERIFIED');
});

test('cancels a verified processing order after confirmation', async () => {
  const store = createMockStore();
  const tools = createTools(store);

  await tools.get_order_details('call-3', {
    orderId: '103',
    phoneLast4: '1177'
  });

  const result = await tools.cancel_order('call-3', {
    orderId: '103',
    confirmed: true
  });

  assert.equal(result.ok, true);
  assert.equal(result.status, 'Cancelled');
});

test('does not cancel without confirmation', async () => {
  const tools = createTools(createMockStore());

  await tools.get_order_details('call-4', {
    orderId: '103',
    phoneLast4: '1177'
  });

  const result = await tools.cancel_order('call-4', {
    orderId: '103',
    confirmed: false
  });

  assert.equal(result.ok, false);
  assert.equal(result.error, 'NOT_CONFIRMED');
});

test('does not cancel a shipped order', async () => {
  const tools = createTools(createMockStore());

  await tools.get_order_details('call-5', {
    orderId: '105',
    phoneLast4: '7345'
  });

  const result = await tools.cancel_order('call-5', {
    orderId: '105',
    confirmed: true
  });

  assert.equal(result.ok, false);
  assert.equal(result.error, 'NOT_CANCELLABLE');
});

test('does not allow cancellation from an unverified session', async () => {
  const tools = createTools(createMockStore());

  const result = await tools.cancel_order('call-6', {
    orderId: '103',
    confirmed: true
  });

  assert.equal(result.ok, false);
  assert.equal(result.error, 'NOT_VERIFIED');
});

test('clears verification when a session ends', async () => {
  const tools = createTools(createMockStore());

  await tools.get_order_details('call-7', {
    orderId: '103',
    phoneLast4: '1177'
  });

  tools.endSession('call-7');

  const result = await tools.cancel_order('call-7', {
    orderId: '103',
    confirmed: true
  });

  assert.equal(result.ok, false);
  assert.equal(result.error, 'NOT_VERIFIED');
});

test('supports English spoken order IDs', async () => {
  const tools = createTools(createMockStore());

  const result = await tools.get_order_details('call-8', {
    orderId: 'one zero one',
    phoneLast4: 'four three two one'
  });

  assert.equal(result.ok, true);
  assert.equal(result.order.orderId, 'ORD-101');
});
