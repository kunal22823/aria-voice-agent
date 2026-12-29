// Policy rules live here, not in the prompt.
// store: find(orderId), cancelIfProcessing(orderId), saveHandoff(data)
export function createTools(store) {
  const sessions = new Map(); // callId -> Set of verified order IDs
  const fail = (error, message) => ({ ok: false, error, message });
  const normalize = id => {
    const m = String(id ?? '').toUpperCase().match(/^\s*(?:ORD)?[\s-]*(\d{3})\s*$/);
    return m ? `ORD-${m[1]}` : null;
  };
  const verified = (callId, id) => sessions.get(callId)?.has(id);

  return {
    async get_order_details(callId, args) {
      const id = normalize(args.orderId);
      const phone = String(args.phoneLast4 ?? '').replace(/\D/g, '');
      if (!id || phone.length !== 4) return fail('MISSING_INPUT', 'Ask for the order ID and last 4 phone digits.');
      const order = await store.find(id);
      // Same reply for unknown order and wrong digits, so IDs cannot be probed.
      if (!order || order.phoneLast4 !== phone) return fail('NOT_VERIFIED', 'Details do not match. Ask again.');
      if (!sessions.has(callId)) sessions.set(callId, new Set());
      sessions.get(callId).add(id);
      const { phoneLast4, _id, __v, ...safe } = order;
      return { ok: true, order: safe };
    },
    async cancel_order(callId, args) {
      const id = normalize(args.orderId);
      if (!id || !verified(callId, id)) return fail('NOT_VERIFIED', 'Verify the order first.');
      if (args.confirmed !== true) return fail('NOT_CONFIRMED', `Ask for a clear yes to cancel ${id}.`);
      const updated = await store.cancelIfProcessing(id);
      if (updated) return { ok: true, orderId: id, status: updated.status };
      const { status } = await store.find(id);
      return fail('NOT_CANCELLABLE', `Order is ${status}. Only Processing orders can be cancelled.`);
    },
    async transfer_to_human(callId, args) {
      const id = normalize(args.orderId);
      const order = id && verified(callId, id) ? await store.find(id) : null;
      await store.saveHandoff({ callId, orderId: id, customerName: order?.customerName ?? null,
        reason: String(args.reason || 'Not specified'), summary: String(args.summary || ''), at: new Date() });
      return { ok: true, message: 'Tell the customer you are connecting them to a person.' };
    }
  };
}
