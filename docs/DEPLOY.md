# Deploy Offer Lens on Vercel (free Hobby plan)

Time: about 25 minutes. Everything here is free. Never paste key values into chat, GitHub, or the video. Do not add a card or upgrade any plan.

## Before you start
- The code is pushed to your GitHub repo (the branch you want live is merged to `main`).
- You have a Supabase project (see `docs/SETUP_SUPABASE.md`) and free Gemini and Groq keys.
- The build was tested: `npm run build` passes.

## Step 1. Import the repo into Vercel
1. Go to https://vercel.com and sign in with GitHub.
2. Click **Add New** → **Project**.
3. Find your Offer Lens repo and click **Import**. If it is missing, click **Adjust GitHub App Permissions** and allow that repo.
4. Framework Preset must say **Next.js**. Leave Build Command, Output Directory and Install Command on their defaults.
5. Open **Environment Variables** and add the names in Step 2 **before** you click Deploy.
6. Choose the **Hobby** plan if asked. Click **Deploy**.

## Step 2. Environment variables (names only)
Add each one for **Production** and **Preview**. Paste the values from your own `.env.local` or dashboards.

| Name | Where the value comes from | Secret? |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio (free key) | Yes |
| `GROQ_API_KEY` | Groq console (free key) | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | No (RLS protects data) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API | **Yes. Server only.** |
| `CRON_SECRET` | Any long random text (`openssl rand -hex 24`) | Yes |

Optional: `GEMINI_MODEL`, `GROQ_MODEL` (only to override the free default models).

Rules:
- Do not put `NEXT_PUBLIC_` in front of the secret ones.
- The security headers read the Supabase URL at build time. If you add or change variables after the first deploy, click **Redeploy**.

## Step 3. Find your live URL
After the deploy finishes, Vercel shows a URL like `https://offer-lens.vercel.app`. In the steps below, replace it with your real URL. Use the production domain, not a long preview URL.

## Step 4. Supabase: Site URL and Redirect URLs
Supabase → **Authentication** → **URL Configuration**.
- **Site URL**: `https://YOUR-APP.vercel.app`
- **Redirect URLs** (add all):
  - `https://YOUR-APP.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`
  - Optional, for preview deploys: `https://*-YOUR-TEAM.vercel.app/auth/callback`
- Click **Save**.

## Step 5. Google OAuth
Google Cloud Console → **APIs & Services** → **Credentials** (or **Google Auth Platform** → **Clients**) → your `Offer Lens web` client.
- **Authorised JavaScript origins**: add `https://YOUR-APP.vercel.app` (keep `http://localhost:3000`).
- **Authorised redirect URIs**: keep only the Supabase one: `https://<your-project-ref>.supabase.co/auth/v1/callback`. Do **not** add the Vercel URL here.
- **Audience**: click **Publish app** so any Google account can sign in, not only test users.
- Save. Google can take a few minutes to apply the change.

## Step 6. Keep-alive (so Supabase does not pause)
`vercel.json` already schedules `GET /api/keepalive` once a day (06:17 UTC). Hobby allows one run per day; Vercel may start it any time inside that hour.
1. Check `CRON_SECRET` is set (Step 2). Vercel sends it as `Authorization: Bearer …` automatically.
2. Vercel → your project → **Settings** → **Cron Jobs**. `/api/keepalive` should be listed. Click **Run** once.
3. Open **Logs**. A good run returns `{"ok":true,"supabase":"alive"}` (status 200).
4. Calling `/api/keepalive` in a browser returns 401. That is correct: only Vercel has the secret.
5. If Supabase ever shows **Paused**: Supabase dashboard → **Restore project**.
6. Calendar reminder: check the Cron Jobs page on Dec 25 and Jan 1.

## Limits this setup respects (Hobby)
- `/api/extract` and `/api/chat` have `maxDuration` 60 seconds in `vercel.json`. Each AI call times out at 25 seconds and may retry once on the other provider, so this is enough. The Hobby ceiling is higher.
- Request bodies: extract accepts up to 80 KB, chat up to 60 KB. PDF text is cut to 16,000 characters. Vercel's own limit is 4.5 MB, so there is a wide margin. PDFs are read in the browser; only text is sent.
- Free AI quotas (Gemini, Groq) are the real limit. The app rate-limits each visitor and falls back between providers.
- Rate limiting is in memory per server instance, so it is best effort, not a hard cap.
- No paid features are configured: no Vercel add-ons, no storage, no analytics, no billing on any key.

## Step 7. Judge-style test checklist
Do this in a **private/incognito window**, not signed in anywhere, on the live URL. Also try your phone.
- [ ] Home page loads in under 3 seconds, no console errors, no "Sign in required".
- [ ] Start a chat with a sample offer (no login). Terms are extracted and a payout chart shows.
- [ ] Paste real offer text, then upload a text PDF. Both work.
- [ ] Ask a follow-up question. The answer streams or appears with no error.
- [ ] Open **Compare**, **Negotiate**, **History** pages. None shows an error page.
- [ ] Export (PDF/other) downloads and opens.
- [ ] Trigger an error on purpose (empty text, very long text over 16,000 characters). You see a clear message, not a crash.
- [ ] "Save my offers" is offered but not forced. Click **Continue with Google** and finish sign-in. You return to the app, signed in.
- [ ] Sign in with an email magic link (check spam). Link opens the live site, not localhost.
- [ ] Saved offers appear after reload. Sign out, then sign in again: still there.
- [ ] A second account cannot see the first account's offers.
- [ ] Delete account works (Settings or menu) and removes the saved data.
- [ ] Open `https://YOUR-APP.vercel.app/.env`, `/.env.local`: both give 404.
- [ ] View page source and Network tab: no key values appear. Only the Supabase URL and anon key are public.
- [ ] Phone screen: layout fits, buttons reachable.
- [ ] Vercel → **Usage**: everything is far below the free limits.

## If something fails
- **Redirects to localhost after Google sign-in**: Supabase Site URL is wrong (Step 4).
- **"redirect_uri_mismatch"**: the Google redirect URI must be the Supabase callback exactly (Step 5).
- **Only test users can sign in**: publish the Google app (Step 5).
- **AI says unavailable / 429**: free quota used up. Wait a minute, or check both keys are set.
- **Sign-in button missing**: Supabase variables not set, or you did not redeploy after adding them.
- **Cron shows 401 in logs**: `CRON_SECRET` is missing or was changed after the last deploy. Redeploy.
