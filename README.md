# Blackstylna

Premium Rock & Metal Merch store — Morocco.

## Structure

```
├── index.html          # Main storefront
├── admin.html          # Admin panel
├── server.ts           # Express API server
├── data/               # Products, orders, bands, settings
├── src/                # React components & styles
├── restore-from-web.cjs
├── apply-patch.cjs
└── seed-database.cjs
```

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` if needed.
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open http://localhost:3000 — Admin: http://localhost:3000/admin

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run lint` | TypeScript check |
