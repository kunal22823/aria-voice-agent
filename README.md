# Aria: voice support agent for Aura Skincare

**Live app:** https://aria-voice-agent-web.onrender.com (open in Chrome and allow the microphone)

The backend runs on a free plan, so the first request after a quiet period can take about a minute.

## Features

- Voice calls in English, Hindi and Hinglish
- Order lookup after verification, cancellation after confirmation, handoff to a human (simulated)
- Control panel: speed, tone, voice with preview, language, reply length, custom instructions
- Speed, voice and wording settings change during a call
- One silence check-in, then a polite goodbye
- Call records with transcript, tools used and structured summary
- Manager dashboard

## Architecture

```mermaid
flowchart LR
  B[React app in browser] <-->|audio| V[Vapi: Deepgram, GPT-4.1 mini, ElevenLabs]
  V -->|tool calls with secret| A[Express API]
  B -->|orders, records, speed change| A
  A --> M[(MongoDB Atlas)]
  A -->|live handoff for speed or voice| V
```

Policy rules for orders are enforced in `backend/tools.js`, not only in the prompt.

## Option A: manager dashboard

It helps the support manager, who cannot listen to every call. It shows calls handled, the share Aria resolved, the top reasons customers call, and which calls still need a person. I chose it because it turns call records into a follow-up list.

## Setup

**Backend**

```bash
cd backend
cp .env.example .env   # MONGODB_URI, VAPI_SECRET, FRONTEND_URL
npm ci
npm test
npm start
```

**Frontend**

```bash
cd frontend
cp .env.example .env   # VITE_VAPI_PUBLIC_KEY, VITE_VAPI_ASSISTANT_ID, VITE_API_URL
npm ci
npm run dev
```

**Vapi**

1. Create an assistant with the function tools `get_order_details`, `cancel_order` and `transfer_to_human`.
2. Point each to `<backend URL>/api/voice/tools` with the header `x-vapi-secret` set to `VAPI_SECRET`.
3. Use `{{tone}}`, `{{language}}`, `{{length}}` and `{{custom}}` in its prompt.
4. The public key must allow assistant overrides and your frontend origin.
5. If your assistant ID differs, set `VAPI_ASSISTANT_ID` on the backend.

## Known limitations

- Speed ranges from 0.7x to 1.2x (voice provider limit), not 1.3x.
- Hindi spoken digits are sometimes misheard.
- Intent, sentiment and summary come from keyword rules and can be wrong.
- Order verification is held in server memory and is lost on restart.
- No record is saved if the tab closes during a call.
- Call history and demo reset have no login.
- The assistant prompt is configured in Vapi, not stored in this repository.
