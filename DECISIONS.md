# Decisions

## Who uses this

Two people. A customer of Aura Skincare who wants a quick, correct answer about an order in English, Hindi or Hinglish. A support manager who decides how Aria sounds and checks what happened on each call.

## Three choices

**1. Vapi instead of my own speech pipeline.** It handles turn-taking, interruptions and streaming. I rejected joining speech-to-text, an LLM and text-to-speech myself because of the four-day limit. The cost is less control: speed cannot be edited in place mid-call, so my backend hands the call to the same assistant with new voice settings.

**2. Rules in code instead of only in the prompt.** The server checks the order ID and phone digits, needs a confirmation flag, and cancels only an order still in Processing. I rejected trusting the model, because a caller or a custom instruction could talk it into breaking policy.

**3. Keyword rules for call records instead of an AI summary.** Tool results come from the server's own log, and intent and sentiment use simple rules. I rejected a second model call to keep it small and predictable. The trade-off is that sentiment and intent can be wrong.

## One thing the AI got wrong

The AI told me to restrict my Vapi public key to one assistant and to turn off transient assistants. After the control panel was added, every call failed to start. In Chrome's Network tab the response was 403: the key did not allow assistant overrides other than variableValues. Removing both restrictions fixed it. The origin restriction stayed.

## What breaks first with 50 calls at once

Vapi's call concurrency. Vapi documents 10 included lines on legacy accounts, and my plan's limit needs checking in the dashboard, so many of the 50 calls would not start. Next, the single free backend instance: verification is kept in memory, so a restart loses it and a second instance would not share it. I would buy more lines, move verification to MongoDB and use a paid instance.
