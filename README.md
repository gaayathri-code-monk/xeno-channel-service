# Xeno Channel Service — Stub

Separate HTTP service that simulates an async messaging provider (WhatsApp, SMS, Email, RCS). Used by [xeno-crm-backend](https://github.com/gaayathrimuralidharan/xeno-crm-backend).

## What It Does

1. Receives a `POST /send` from the CRM
2. Responds **202 Accepted** immediately (non-blocking)
3. Runs an async simulation that fires delivery events back to the CRM's `/api/receipts` at realistic intervals

## Channel Profiles

| Channel | Delivery | Open | Click | Conv | Delivery delay |
|---|---|---|---|---|---|
| WhatsApp | 95% | 70% | 40% | 25% | 400–1300ms |
| SMS | 88% | 45% | 20% | 15% | 300–1000ms |
| Email | 82% | 28% | 12% | 8% | 800–3300ms |
| RCS | 79% | 55% | 30% | 18% | 500–1700ms |

*Based on Indian D2C industry benchmarks.*

## Running

```bash
npm install
npm start   # starts on port 4000
```

## API

### POST /send

```json
{
  "commId":      "m-c123-SH001",
  "channel":     "WhatsApp",
  "recipient":   "priya.sharma@mail.com",
  "message":     "Hey Priya, we miss you!",
  "callbackUrl": "http://localhost:3000/api/receipts"
}
```

Returns `202 { accepted: true, commId }` immediately.

Fires async POSTs to `callbackUrl` with:
```json
{ "commId": "m-c123-SH001", "status": "delivered", "channel": "WhatsApp", "ts": "..." }
```

Possible statuses (in order): `delivered` | `failed` | `opened` | `read` | `clicked` | `converted`
