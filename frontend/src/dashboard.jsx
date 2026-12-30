import { useEffect, useState } from 'react';

const label = s => s.replaceAll('_', ' ').toLowerCase();

export default function Dashboard({ api, refresh }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(`${api}/api/calls/stats`).then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(s => { setStats(s); setError(false); }).catch(() => setError(true));
  }, [api, refresh]);
  return (
    <>
      <h2>Manager dashboard</h2>
      {error && <p className="error">Cannot load the dashboard. Refresh in a minute.</p>}
      {stats && (
        <>
          <p><b>{stats.total}</b> calls handled, <b>{stats.resolvedShare}%</b> resolved by Aria</p>
          <h3>Top reasons</h3>
          {stats.topReasons.map(([reason, n]) => <p key={reason}>{label(reason)}: {n}</p>)}
          <h3>Needs follow-up ({stats.followUps.length})</h3>
          {stats.followUps.map(f => <p key={f.callId}><b>{f.callId}</b> {label(f.status)}: {f.summary}</p>)}
        </>
      )}
    </>
  );
}
