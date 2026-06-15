/**
 * Xeno Channel Service — Stub
 *
 * A separate HTTP service that simulates a real messaging provider.
 * The CRM POSTs a message here; this service fires async callbacks
 * back to the CRM's /api/receipts endpoint at realistic intervals.
 *
 * This mirrors how real providers work:
 *   WhatsApp Business API → delivery webhooks
 *   Twilio SMS → StatusCallback URL
 *   SendGrid Email → Event Webhook
 *
 * Key properties:
 *  - Stateless: no database needed — simulation state lives in setTimeout chains
 *  - Non-blocking: responds 202 Accepted immediately, simulates async
 *  - Observable: logs every outbound callback for debugging
 */

import express from 'express';
import cors    from 'cors';
import { simulate } from './simulate.js';

const PORT = process.env.PORT || 4000;
const app  = express();

app.use(cors());
app.use(express.json());

/**
 * POST /send
 * Body: { commId, channel, recipient, message, callbackUrl }
 *
 * Responds 202 immediately; triggers async simulation in background.
 */
app.post('/send', (req, res) => {
  const { commId, channel, recipient, message, callbackUrl } = req.body;

  if (!commId || !channel || !callbackUrl) {
    return res.status(400).json({ error: 'commId, channel, and callbackUrl are required' });
  }

  console.log(`[channel] accepted  ${channel.padEnd(9)} ${commId}  →  ${recipient || 'N/A'}`);
  res.status(202).json({ accepted: true, commId });

  // Kick off async simulation — does not block the response
  simulate({ commId, channel, callbackUrl })
    .then(() => console.log(`[channel] done       ${channel.padEnd(9)} ${commId}`))
    .catch(e  => console.error(`[channel] sim error  ${commId}: ${e.message}`));
});

app.get('/health', (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

app.listen(PORT, () => {
  console.log(`\n📡 Xeno Channel Service  →  http://localhost:${PORT}`);
  console.log(`   POST /send  { commId, channel, recipient, message, callbackUrl }\n`);
});
