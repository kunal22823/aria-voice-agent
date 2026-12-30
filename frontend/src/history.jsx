import { useEffect, useState } from 'react';

export default function History({ api, refresh }) {
  const [calls, setCalls] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(`${api}/api/calls`).then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(c => { setCalls(c); setError(false); }).catch(() => setError(true));
  }, [api, refresh]);
  return (
    <>
      <h2>Call history</h2>
      {error && <p className="error">Cannot load call history. Refresh in a minute.</p>}
      {calls?.length === 0 && <p>No calls yet. Finished calls appear here.</p>}
      {calls?.map((c, i) => (
        <details key={c.callId} open={i === 0 && refresh > 0}>
          <summary><b>{c.callId}</b> {new Date(c.createdAt).toLocaleString()}: {c.record.call_summary}</summary>
          {c.handoff && (
            <p className="handoff"><b>Handed to a human</b><br />
              Customer: {c.handoff.customerName ?? 'Not verified'}<br />Order: {c.handoff.orderId ?? 'None'}<br />
              Reason: {c.handoff.reason}<br />Summary: {c.handoff.summary}</p>
          )}
          <pre>{JSON.stringify(c.record, null, 2)}</pre>
          <h3>Transcript</h3>
          {c.transcript.map((l, j) => <p key={j}><small>{l.time}</small> <b>{l.role === 'user' ? 'Customer' : 'Aria'}:</b> {l.text}</p>)}
          <h3>Tools used</h3>
          {c.tools.length ? c.tools.map((t, j) => <p key={j}>{t.name}: {t.ok ? 'succeeded' : t.error}</p>) : <p>None</p>}
        </details>
      ))}
    </>
  );
}
