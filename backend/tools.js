
import { toDigits } from './digits.js';

const normalizeOrderId = (input) => {
  const text = String(input ?? '')
    .trim()
    .replace(/^order\s*/i, '')
    .replace(/^ord[-\s]*/i, '');

  const digits = toDigits(text);

  return /^\d{3}$/.test(digits)
    ? `ORD-${digits}`
    : null;
};

export function createTools(store) {
  const sessions = new Map();

  const fail = (error, message) => ({
    ok: false,
    error,
    message
  });

  const verified = (callId, orderId) =>
    sessions.get(callId)?.has(orderId) ?? false;

  return {
    async get_order_details(callId, args = {}) {
      const id = normalizeOrderId(args.orderId);
      const phone = toDigits(args.phoneLast4);

      if (!id || phone.length !== 4) {
        return fail(
          'MISSING_INPUT',
          'Ask for the order ID and last four phone digits.'
        );
      }

      const order = await store.find(id);

      if (!order || String(order.phoneLast4) !== phone) {
        return fail(
          'NOT_VERIFIED',
          'Details do not match. Please check and try again.'
        );
      }

      if (!sessions.has(callId)) {
        sessions.set(callId, new Set());
      }

      sessions.get(callId).add(id);

      const {
        phoneLast4,
        _id,
        __v,
        ...safeOrder
      } = order;

      return {
        ok: true,
        order: safeOrder
      };
    },

    async cancel_order(callId, args = {}) {
      const id = normalizeOrderId(args.orderId);

      if (!id || !verified(callId, id)) {
        return fail(
          'NOT_VERIFIED',
          'Verify the order before cancellation.'
        );
      }

      if (args.confirmed !== true) {
        return fail(
          'NOT_CONFIRMED',
          `Ask for a clear yes before cancelling ${id}.`
        );
      }

      const updated = await store.cancelIfProcessing(id);

      if (updated) {
        return {
          ok: true,
          orderId: id,
          status: updated.status
        };
      }

      const order = await store.find(id);

      if (!order) {
        return fail(
          'NOT_CANCELLABLE',
          'Order not found.'
        );
      }

      return fail(
        'NOT_CANCELLABLE',
        `Order is ${order.status}. Only Processing orders can be cancelled.`
      );
    },

    async transfer_to_human(callId, args = {}) {
      const id = normalizeOrderId(args.orderId);

      const order =
        id && verified(callId, id)
          ? await store.find(id)
          : null;

      await store.saveHandoff({
        callId,
        orderId: id,
        customerName: order?.customerName ?? null,
        reason: String(args.reason || 'Not specified'),
        summary: String(args.summary || ''),
        at: new Date()
      });

      return {
        ok: true,
        message: 'Tell the customer you are connecting them to a person.'
      };
    },

    endSession(callId) {
      sessions.delete(callId);
    }
  };
}
