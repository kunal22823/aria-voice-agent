// Builds the call record. Tool facts come from the server's own log, not the browser.
const hinglish = /\b(hai|hain|mera|meri|mujhe|kya|nahi|nahin|kar|karna|chahiye|kahan|haan|aap)\b/i;

export function buildRecord(transcript, logs, settings = {}) {
  const said = transcript.filter(l => l.role === 'user').map(l => l.text).join(' ');
  const ok = name => logs.some(l => l.name === name && l.ok);
  const used = [...new Set(logs.map(l => l.name))];
  const handoff = ok('transfer_to_human');
  const order = [...logs].reverse().find(l => l.orderId && l.ok)?.orderId ?? null;
  const damaged = /damage|broken|defective|टूट|खराब|डैमेज|kharab|toot/i.test(said);
  const intent = damaged ? 'DAMAGED_PRODUCT'
    : used.includes('cancel_order') || /cancel|कैंसल|रद्द/i.test(said) ? 'CANCEL_ORDER'
    : /return|refund|वापस|रिफंड/i.test(said) ? 'RETURN_REQUEST'
    : used.includes('get_order_details') ? 'ORDER_STATUS'
    : handoff ? 'HUMAN_HANDOFF' : 'GENERAL_QUERY';
  const failed = logs.length > 0 && !ok('get_order_details') && !ok('cancel_order')
    && !logs.some(l => l.error === 'NOT_CANCELLABLE');
  const status = handoff ? 'ESCALATED' : !said || failed || damaged ? 'UNRESOLVED' : 'RESOLVED';
  const hindi = /[\u0900-\u097F]/.test(said), latin = /[a-z]{2,}/i.test(said);
  const language = hinglish.test(said) || (hindi && latin) ? 'Hinglish' : hindi ? 'Hindi' : 'English';
  const sentiment = /angry|worst|bad|useless|damage|डैमेज|broken|complain|खराब|टूट|बेकार|गुस्सा|kharab|bekar/i.test(said) ? 'NEGATIVE'
    : /thank|great|good|धन्यवाद|शुक्रिया|shukriya|accha/i.test(said) ? 'POSITIVE' : 'NEUTRAL';
  const outcome = ok('cancel_order') ? 'The order was cancelled.' : handoff ? 'Handed off to a human.'
    : damaged ? 'Damage reported, but not handed to a human.'
    : status === 'RESOLVED' ? 'Answered by Aria.' : 'Not resolved.';
  return {
    customer_intent: intent, order_id: order, customer_verified: ok('get_order_details'),
    resolution_status: status, tools_used: used, handed_off_to_human: handoff, language,
    customer_sentiment: sentiment,
    voice_settings: { speed: settings.speed, tone: settings.tone, reply_length: settings.length },
    call_summary: `${intent.replaceAll('_', ' ').toLowerCase()}${order ? ` for ${order}` : ''}. ${outcome}`
  };
}
