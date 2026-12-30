// Changes speed or voice mid-call by handing the call to the same assistant with new settings.
const ASSISTANT = process.env.VAPI_ASSISTANT_ID || '5c85c62a-8aa4-40e6-af8e-63b7e5ab243c';

export function handoffRequest({ controlUrl, voice, speed, variables } = {}) {
  let url;
  try { url = new URL(controlUrl); } catch { return null; }
  // Only Vapi's own control URLs, so this route cannot be used to reach other hosts.
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.vapi.ai') || !url.pathname.endsWith('/control')) return null;
  if (!['sarah', 'matilda'].includes(voice) || !(speed >= 0.7 && speed <= 1.2)) return null;
  const variableValues = Object.fromEntries(['tone', 'language', 'length', 'custom']
    .map(k => [k, String(variables?.[k] ?? '').slice(0, 600)]));
  return { url: url.href, body: { type: 'handoff', destination: {
    type: 'assistant', assistantId: ASSISTANT, contextEngineeringPlan: { type: 'all' },
    assistantOverrides: { variableValues, firstMessageMode: 'assistant-waits-for-user',
      voice: { provider: '11labs', model: 'eleven_flash_v2_5', voiceId: voice, speed } } } } };
}
