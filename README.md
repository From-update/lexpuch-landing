# LexPunch Landing Page (Upcoming / Coming Soon)

Standalone React + Vite + Tailwind CSS landing page for **`lexpunch.lexiontech.in`**.

## Local Development

```bash
cd landing-page
npm install
npm run dev
```

Opens at `http://localhost:5174`.

## Production Build

```bash
npm run build
```

Outputs static assets to `dist/`.

## Deploy on Vercel (`lexpunch.lexiontech.in`)

1. Go to Vercel → **Add New → Project** and import `From-update/lexpuch-landing`.
2. Keep the default Vite settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./` *(leave default)*
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Optional environment variables (see `.env.example`):
   - `VITE_WAITLIST_ENDPOINT` — POST webhook/API URL to collect Early Access signups.
   - `VITE_CONTACT_EMAIL` — Contact email displayed in the Early Access section.
   - `VITE_ADMIN_APP_URL` — Shows an **Admin Sign In** link in the header once the dashboard is live.
4. Click **Deploy**, then go to **Settings → Domains** and add `lexpunch.lexiontech.in`.
5. In your `lexiontech.in` DNS panel, add the exact `CNAME` record Vercel displays (`Name`: `lexpunch`).
