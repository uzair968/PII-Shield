# PII Shield — Official Data Sanitization & Compliance Portal

A privacy-first full-stack web application designed in an Official Government (NIC / USWDS) portal style. All file reading, PII regex detection, Luhn Mod-10 validation, redaction, and sanitized file exports execute **100% locally in the browser**—zero raw text or detected PII is ever transmitted to the backend.

## Architecture

- **Frontend (`/client`)**: React 19, Vite, Tailwind CSS v4, Lucide Icons.
  - Client-side detection engine (`client/src/engine/piiEngine.js`) supporting overlap resolution (earliest start, longest match wins) for Emails, Phone Numbers (Indian & International), IPv4 (`0–255` octets), Indian PAN, Aadhaar format (`12 digits starting 2–9`), and Credit Cards (`13–19 digits` with Luhn Mod-10 verification).
  - Three live redaction modes: **Full Mask** (with optional typed labels), **Partial Mask**, and **Consistent Pseudonymization** (with session Pseudonym Mapping Register).
  - Live synchronized side-by-side diff, copy to clipboard, and `_sanitized` `.txt`/`.csv` download.
  - Accessibility utility bar (`A-`, `A`, `A+` font scaling and High Contrast Mode).
- **Backend (`/server`)**: Node.js, Express, SQLite (`better-sqlite3`), Zod strict request validation, CORS.
  - Stores **only anonymized metadata** (rejects unexpected raw text fields via `.strict()` Zod schema).
  - Auto-initializes SQLite (`server/data/pii-shield.sqlite`) with 3 default policy presets (*Standard Gov Compliance*, *Financial & PCI-DSS*, *Support Desk Minimal*).
  - Compliance Certificate & Ledger export (`GET /api/audits/export?format=json|csv`).

## Quick Start

```bash
npm run dev
```

- Frontend: `http://localhost:5173` (proxying `/api` to `http://localhost:5000`)
- Backend API: `http://localhost:5000`

## Verification Tests

```bash
npm run test:engine
npm run test:server
npm run build
```
