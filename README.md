# LexPunch Web (Landing Page + Admin Dashboard)

Single Vercel-ready repository serving both:
- **`/`** (`https://lexpunch.lexiontech.in/`) — Upcoming React Landing Page
- **`/lexpunch/`** (`https://lexpunch.lexiontech.in/lexpunch/login`) — Full LexPunch Admin Dashboard

## Local Development

```bash
npm install
npm run dev        # Landing page at http://localhost:5174
npm run dev:admin  # Admin dashboard at http://localhost:5173/lexpunch/
```

## Production Build (Single Vercel Output)

```bash
npm run build
```

Outputs:
- `dist/` — Landing Page
- `dist/lexpunch/` — Admin Dashboard (`base: '/lexpunch/'`)

## Vercel Environment Variables

1. **`VITE_API_BASE_URL`** *(required for Admin Dashboard login)* — your deployed backend API URL, e.g.:
   `https://lexpunch-api.lexiontech.in/api/v1`
   *(Also set `CORS_ALLOWED_ORIGINS=https://lexpunch.lexiontech.in` on the backend server.)*
2. **`VITE_WAITLIST_ENDPOINT`** *(optional)* — webhook/API URL to collect Early Access signups.
3. **`VITE_CONTACT_EMAIL`** *(optional)* — contact email shown in the Early Access section.
4. **`VITE_ADMIN_APP_URL`** *(optional)* — overrides the **Admin Sign In** link (defaults to `/lexpunch/login`).

## Vercel Project Settings (`From-update/lexpuch-landing`)

- **Framework Preset:** `Vite`
- **Root Directory:** `./`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Custom Domain:** `lexpunch.lexiontech.in`
