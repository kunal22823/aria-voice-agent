import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import VapiModule from '@vapi-ai/web';
import './style.css';

const { VITE_VAPI_PUBLIC_KEY: KEY, VITE_VAPI_ASSISTANT_ID: ID, VITE_API_URL: API = '' } = import.meta.env;
const Vapi = VapiModule.default ?? VapiModule; // CommonJS interop
const vapi = KEY ? new Vapi(KEY) : null;

function App() {
  const [status, setStatus] = useState('Ready');
  const [lines, setLines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const heardAt = useRef(null), delay = useRef(null);

  const loadOrders = async () => {
    try {
      const r = await fetch(`${API}/api/orders`);
      if (!r.ok) throw new Error();
      setOrders(await r.json());
    } catch { setError('Cannot load orders. The server may be waking up, so try again in a minute.'); }
  };
  const reset = async () => {
    try {
      const r = await fetch(`${API}/api/orders/reset`, { method: 'POST' });
      if (!r.ok) throw new Error();
      setError(''); await loadOrders();
    } catch { setError('Reset failed. Try again.'); }
  };

  useEffect(() => {
    loadOrders();
    if (!vapi) { setError('Voice is not set up: the Vapi public key is missing.'); return; }
    const on = {
      'call-start': () => setStatus('Listening'),
      'call-end': () => { setStatus('Ready'); loadOrders(); },
      'speech-start': () => {
        setStatus('Speaking');
        if (heardAt.current) delay.current = (Date.now() - heardAt.current) / 1000;
        heardAt.current = null;
      },
      'speech-end': () => { setStatus('Listening'); loadOrders(); },
      message: m => {
        if (m.type !== 'transcript' || m.transcriptType !== 'final') return;
        const line = { role: m.role, text: m.transcript, time: new Date().toLocaleTimeString() };
        if (m.role === 'user') { heardAt.current = Date.now(); setStatus('Thinking'); }
        else { line.delay = delay.current; delay.current = null; }
        setLines(l => [...l, line]);
      },
      error: () => { setError('The call failed. Check your connection and try again.'); setStatus('Ready'); vapi.stop(); }
    };
    Object.entries(on).forEach(([k, f]) => vapi.on(k, f));
    return () => { Object.entries(on).forEach(([k, f]) => vapi.off(k, f)); };
  }, []);

  const start = async () => {
    setError(''); setLines([]); heardAt.current = delay.current = null; setStatus('Connecting');
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      mic.getTracks().forEach(t => t.stop());
    } catch { setError('Microphone is blocked. Allow it in your browser’s address bar, then start again.'); setStatus('Ready'); return; }
    try { if (!(await vapi.start(ID))) throw new Error(); }
    catch { setError('Could not start the call. Try again shortly.'); setStatus('Ready'); }
  };

  return (
    <main>
      <section>
        <h1>Talk to Aria</h1>
        <p>Aura Skincare support in English, Hindi or Hinglish.</p>
        <div className="bar">
          {status === 'Ready'
            ? <button onClick={start} disabled={!vapi}>Start call</button>
            : <button className="end" onClick={() => { vapi.stop(); setStatus('Ready'); }}>End call</button>}
          <strong role="status">{status}</strong>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <ol>
          {!lines.length && <li>The transcript appears here once you start talking.</li>}
          {lines.map((l, i) => (
            <li key={i} className={l.role}>
              <b>{l.role === 'user' ? 'You' : 'Aria'}</b> <small>{l.time}{l.delay != null && `, replied in about ${l.delay.toFixed(1)} s`}</small>
              <div>{l.text}</div>
            </li>
          ))}
        </ol>
      </section>
      <aside>
        <h2>Test orders</h2>
        {orders.map(o => (
          <p key={o.orderId}><b>{o.orderId}</b> digits {o.phoneLast4}<br />{o.customerName}, {o.status}</p>
        ))}
        <button onClick={reset}>Reset demo data</button>
      </aside>
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
