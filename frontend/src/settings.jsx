import { useState } from 'react';

export const DEFAULTS = { speed: 1, tone: 'Friendly', voice: 'sarah', language: 'Auto-detect', length: 'Short', custom: '' };
const VOICES = { sarah: 'Sarah', matilda: 'Matilda' };
const TONES = {
  Friendly: 'Friendly: casual, upbeat wording and use the customer’s first name.',
  Formal: 'Formal: respectful full sentences, "sir" or "ma’am", no slang.',
  Empathetic: 'Empathetic: first acknowledge how the customer feels, then answer gently.'
};

export const voiceFor = s => ({ provider: '11labs', model: 'eleven_flash_v2_5', voiceId: s.voice, speed: s.speed });
export const variablesFor = s => ({
  tone: TONES[s.tone],
  language: s.language === 'Auto-detect' ? 'Match the customer' : `Always reply in ${s.language}`,
  length: s.length === 'Short' ? 'One or two short sentences' : 'Three or four sentences with helpful detail',
  custom: s.custom.trim() || 'None'
});

export function useSettings() {
  const [settings, set] = useState(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('aria-settings')) }; }
    catch { return DEFAULTS; }
  });
  const save = next => {
    set(next);
    try { localStorage.setItem('aria-settings', JSON.stringify(next)); } catch { /* storage unavailable */ }
  };
  return [settings, save];
}

export function Panel({ settings, onChange, onPreview, inCall }) {
  const change = key => e => onChange({ ...settings, [key]: key === 'speed' ? Number(e.target.value) : e.target.value });
  const note = inCall && <em> Changes during this call</em>;
  const select = (key, label, options, extra) => (
    <label>{label}{extra}
      <select value={settings[key]} onChange={change(key)}>{options.map(o => <option key={o}>{o}</option>)}</select>
    </label>
  );
  return (
    <fieldset>
      <legend>How Aria speaks</legend>
      <label>Speed {settings.speed.toFixed(2)}x{note}
        <input type="range" min="0.7" max="1.2" step="0.05" value={settings.speed} onChange={change('speed')} />
      </label>
      {select('tone', 'Tone', Object.keys(TONES))}
      {select('language', 'Language', ['Auto-detect', 'English', 'Hindi', 'Hinglish'])}
      {select('length', 'Reply length', ['Short', 'Detailed'])}
      <p>Voice{note}</p>
      {Object.entries(VOICES).map(([id, name]) => (
        <p key={id}>
          <label><input type="radio" name="voice" value={id} checked={settings.voice === id} onChange={change('voice')} /> {name}</label>
          <button type="button" disabled={inCall} onClick={() => onPreview(id)}>Preview {name}</button>
        </p>
      ))}
      <label>Custom instructions
        <textarea rows="3" maxLength="500" value={settings.custom} onChange={change('custom')} placeholder="This week: 10% off orders above ₹999." />
      </label>
      <button type="button" onClick={() => onChange(DEFAULTS)}>Reset to default</button>
    </fieldset>
  );
}
