import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import VapiModule from '@vapi-ai/web';
import './style.css';
import History from './history.jsx';
import Dashboard from './dashboard.jsx';
import { Panel, useSettings, voiceFor, variablesFor } from './settings.jsx';

const { VITE_VAPI_PUBLIC_KEY: KEY, VITE_VAPI_ASSISTANT_ID: ID, VITE_API_URL: API = '' } = import.meta.env;
const Vapi = VapiModule.default ?? VapiModule; // CommonJS interop
const vapi = KEY ? new Vapi(KEY) : null;

const PAGES = { call: 'Call', dashboard: 'Dashboard', settings: 'Settings' };
const pageFromHash = () => (Object.hasOwn(PAGES, location.hash.slice(1)) ? location.hash.slice(1) : 'call');

function App() {
  const [page, setPage] = useState(pageFromHash);
  useEffect(() => {
    const change = () => setPage(pageFromHash());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const [status, setStatus] = useState('Ready');
  const [lines, setLines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [settings, setSettings] = useSettings();
  const preview = useRef(false), sent = useRef('');
  const control = useRef(null), applied = useRef('');
  const quiet = useRef(null), nudged = useRef(false), language = useRef('Auto-detect');
  const log = useRef([]), callId = useRef(null), used = useRef(null);
  const [saved, setSaved] = useState(0);
  const [handoff, setHandoff] = useState(null);
  const live = ['Listening', 'Thinking', 'Speaking'].includes(status);
  useEffect(() => {
    if (!live || handoff || preview.current) return;
    const timer = setInterval(async () => {
      if (!callId.current) return;
      try {
        const r = await fetch(`${API}/api/calls/handoff/${callId.current}`);
        if (r.ok) setHandoff(await r.json());
      } catch { /* try again on the next tick */ }
    }, 2000);
    return () => clearInterval(timer);
  }, [live, handoff]);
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

  const saveCall = async () => {
    const vapiCallId = callId.current;
    callId.current = null;
    if (!vapiCallId || preview.current) return;
    try {
      const r = await fetch(`${API}/api/calls`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ vapiCallId, transcript: log.current, settings: used.current }) });
      if (!r.ok) throw new Error();
      const record = await r.json();
      if (record.handoff) setHandoff(record.handoff);
      setSaved(n => n + 1);
    } catch { setError('The call ended, but its record could not be saved.'); }
  };

  // Silence: check in once, then say goodbye and end the call.
  const stopTimer = () => clearTimeout(quiet.current);
  const startTimer = () => {
    stopTimer();
    quiet.current = setTimeout(() => {
      const hindi = language.current === 'Hindi';
      if (nudged.current) {
        vapi.say(hindi ? 'आपकी आवाज़ नहीं आ रही है, इसलिए मैं कॉल समाप्त कर रही हूँ। धन्यवाद।'
          : 'I still cannot hear you, so I will end the call. Thank you for calling Aura Skincare.', true);
      } else {
        nudged.current = true;
        vapi.say(hindi ? 'क्या आप अभी भी लाइन पर हैं?' : 'Are you still there?');
      }
    }, 9000);
  };

  useEffect(() => {
    loadOrders();
    if (!vapi) { setError('Voice is not set up: the Vapi public key is missing.'); return; }
    const on = {
      'call-start': () => setStatus('Listening'),
      'call-end': () => { stopTimer(); saveCall(); preview.current = false; setStatus('Ready'); loadOrders(); },
      'speech-start': () => {
        stopTimer();
        setStatus('Speaking');
        if (heardAt.current) delay.current = (Date.now() - heardAt.current) / 1000;
        heardAt.current = null;
      },
      'speech-end': () => { setStatus('Listening'); loadOrders(); if (preview.current) vapi.stop(); else startTimer(); },
      message: m => {
        if (m.type === 'transcript' && m.role === 'user') { stopTimer(); nudged.current = false; }
        if (preview.current || m.type !== 'transcript' || m.transcriptType !== 'final') return;
        const line = { role: m.role, text: m.transcript, time: new Date().toLocaleTimeString() };
        if (m.role === 'user') { heardAt.current = Date.now(); setStatus('Thinking'); }
        else { line.delay = delay.current; delay.current = null; }
        log.current.push(line);
        setLines(l => [...l, line]);
      },
      error: e => {
        stopTimer();
        // The voice library reports a server-side hang-up as an error; call-end handles it.
        if (/meeting has ended|ejected/i.test(JSON.stringify(e) ?? '')) return; setError('The call failed. Check your connection and try again.'); setStatus('Ready'); vapi.stop(); }
    };
    Object.entries(on).forEach(([k, f]) => vapi.on(k, f));
    return () => { Object.entries(on).forEach(([k, f]) => vapi.off(k, f)); };
  }, []);

  // Send changed wording settings into the live call, after typing pauses.
  useEffect(() => {
    if (preview.current || !['Listening', 'Thinking', 'Speaking'].includes(status)) return;
    const v = variablesFor(settings), next = JSON.stringify(v);
    if (next === sent.current) return;
    const timer = setTimeout(() => {
      sent.current = next;
      vapi.send({ type: 'add-message', triggerResponseEnabled: false, message: { role: 'system',
        content: `From your next reply: Tone: ${v.tone} Language: ${v.language}. Length: ${v.length}. Manager note: ${v.custom}. Store policies always override these.` } });
    }, 800);
    return () => clearTimeout(timer);
  }, [settings, status]);

  // Speed and voice cannot be edited in place, so the backend hands the call over.
  useEffect(() => {
    if (!live || preview.current) return;
    const next = `${settings.voice} ${settings.speed}`;
    if (next === applied.current) return;
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`${API}/api/calls/speed`, { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ controlUrl: control.current, voice: settings.voice, speed: settings.speed,
            variables: variablesFor(settings) }) });
        if (!r.ok) throw new Error();
        applied.current = next; used.current = settings; setError('');
      } catch { setError('Could not change speed or voice on this call. It applies from the next call.'); }
    }, 1000);
    return () => clearTimeout(timer);
  }, [settings, live]);

  const start = async previewVoice => {
    preview.current = Boolean(previewVoice);
    const s = previewVoice ? { ...settings, voice: previewVoice } : settings;
    sent.current = JSON.stringify(variablesFor(s));
    applied.current = `${s.voice} ${s.speed}`; control.current = null;
    stopTimer(); nudged.current = false; language.current = s.language;
    setHandoff(null); log.current = []; callId.current = null; used.current = s;
    setError(''); setLines([]); heardAt.current = delay.current = null; setStatus('Connecting');
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      mic.getTracks().forEach(t => t.stop());
    } catch { setError('Microphone is blocked. Allow it in your browser’s address bar, then start again.'); setStatus('Ready'); return; }
    try {
      const call = await vapi.start(ID, { voice: voiceFor(s), variableValues: variablesFor(s),
      ...(previewVoice && { firstMessage: 'Hi, I am Aria from Aura Skincare. This is how I sound.', maxDurationSeconds: 20 }) });
      if (!call) throw new Error();
      callId.current = call.id;
      control.current = call.monitor?.controlUrl;
    }
    catch { setError('Could not start the call. Try again shortly.'); setStatus('Ready'); }
  };

  return (
    <>
    <nav>
      <span>Aura Skincare Support</span>
      {Object.entries(PAGES).map(([id, name]) => (
        <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{name}</a>
      ))}
      {status !== 'Ready' && <em>Call: {status}</em>}
    </nav>
    <main hidden={page !== 'call'}>
      <section>
        <h1>Talk to Aria</h1>
        <p>Aura Skincare support in English, Hindi or Hinglish.</p>
        <div className="bar">
          {status === 'Ready'
            ? <button onClick={() => start()} disabled={!vapi}>Start call</button>
            : <button className="end" onClick={() => { stopTimer(); vapi.stop(); setStatus('Ready'); }}>End call</button>}
          <strong role="status">{status}</strong>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {handoff && (
          <div className="handoff" role="alert">
            <h2>Connecting to a person (simulated)</h2>
            <p>Customer: {handoff.customerName ?? 'Not verified'}<br />Order: {handoff.orderId ?? 'None'}<br />
              Reason: {handoff.reason}<br />Summary: {handoff.summary}</p>
          </div>
        )}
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
    <div className="page" hidden={page !== 'dashboard'}>
        <Dashboard api={API} refresh={saved} />
        <History api={API} refresh={saved} />
    </div>
    <div className="page narrow" hidden={page !== 'settings'}>
      <h1>Settings</h1>
      {error && <p className="error">{error}</p>}
        <Panel settings={settings} onChange={setSettings} onPreview={start} inCall={status !== 'Ready'} />
    </div>
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
