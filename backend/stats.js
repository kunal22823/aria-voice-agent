export function buildStats(calls) {
  const reasons = {};
  for (const { record } of calls) reasons[record.customer_intent] = (reasons[record.customer_intent] ?? 0) + 1;
  const resolved = calls.filter(c => c.record.resolution_status === 'RESOLVED').length;
  return {
    total: calls.length,
    resolvedShare: calls.length ? Math.round((resolved / calls.length) * 100) : 0,
    topReasons: Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 5),
    followUps: calls.filter(c => c.record.resolution_status !== 'RESOLVED')
      .map(c => ({ callId: c.callId, status: c.record.resolution_status, summary: c.record.call_summary }))
  };
}
