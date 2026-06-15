/**
 * Delivery simulation engine.
 *
 * Models the real async lifecycle of a channel message:
 *   dispatched → delivered/failed → opened → read → clicked → converted
 *
 * Channel-specific delivery rates and timing windows are based on
 * industry benchmarks for Indian D2C brands (WhatsApp > SMS > Email > RCS).
 *
 * At scale: this would be replaced by real provider webhooks (e.g. WhatsApp
 * Business API delivery receipts, Twilio StatusCallback, SendGrid Events).
 */

const CHANNEL_PROFILES = {
  WhatsApp: { deliveryRate: 0.95, openRate: 0.70, clickRate: 0.40, convRate: 0.25, d1: [400,  900],  d2: [500,  2000], d3: [300, 2500] },
  SMS:      { deliveryRate: 0.88, openRate: 0.45, clickRate: 0.20, convRate: 0.15, d1: [300,  700],  d2: [800,  3000], d3: [500, 3000] },
  Email:    { deliveryRate: 0.82, openRate: 0.28, clickRate: 0.12, convRate: 0.08, d1: [800,  2500], d2: [2000, 8000], d3: [1000,5000] },
  RCS:      { deliveryRate: 0.79, openRate: 0.55, clickRate: 0.30, convRate: 0.18, d1: [500,  1200], d2: [600,  2500], d3: [400, 2800] },
};

function rand(min, max) { return min + Math.random() * (max - min); }
function delay(ms)       { return new Promise(r => setTimeout(r, ms)); }

async function postCallback(callbackUrl, body) {
  try {
    await fetch(callbackUrl, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
      signal:  AbortSignal.timeout(8000),
    });
  } catch (e) {
    console.warn(`[sim] callback failed ${callbackUrl}: ${e.message}`);
  }
}

export async function simulate({ commId, channel, callbackUrl }) {
  const p = CHANNEL_PROFILES[channel] || CHANNEL_PROFILES.SMS;

  // Stage 1 — delivery
  await delay(rand(...p.d1));
  const delivered = Math.random() < p.deliveryRate;
  await postCallback(callbackUrl, { commId, status: delivered ? 'delivered' : 'failed', channel, ts: new Date().toISOString() });
  if (!delivered) return;

  // Stage 2 — open
  await delay(rand(...p.d2));
  if (Math.random() < p.openRate) {
    await postCallback(callbackUrl, { commId, status: 'opened', channel, ts: new Date().toISOString() });

    // Stage 3 — read → click → convert (sequential probability chain)
    await delay(rand(...p.d3) * 0.4);
    if (Math.random() < 0.75) {
      await postCallback(callbackUrl, { commId, status: 'read', channel, ts: new Date().toISOString() });
    }

    if (Math.random() < p.clickRate) {
      await postCallback(callbackUrl, { commId, status: 'clicked', channel, ts: new Date().toISOString() });
      await delay(rand(200, 1500));
      if (Math.random() < p.convRate) {
        await postCallback(callbackUrl, { commId, status: 'converted', channel, ts: new Date().toISOString() });
      }
    }
  }
}
