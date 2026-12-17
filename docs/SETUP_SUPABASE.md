# Set up sign-in and the database (Supabase, free)

Sign-in is **optional**. The app works for everyone without it ("guest mode"). Do these steps only if you want "Save my offers" to work. Total time: about 20 minutes. Everything here is free. Never paste your keys into chat, GitHub, or the video.

## What you will create
1. A Supabase project (database + login).
2. A Google OAuth client (for "Continue with Google").
3. Environment variables (locally and on Vercel).

---

## Step 1. Create the Supabase project
1. Go to https://supabase.com and click **Start your project**. Sign in with GitHub.
2. Click **New project**. Pick the **Free** plan.
3. Name: `offer-lens`. Choose a database password (save it in your password manager; the app does not need it). Region: closest to your users (for example Mumbai or Frankfurt).
4. Click **Create new project**. Wait about 2 minutes.

## Step 2. Run the database migration
1. In the left menu click **SQL Editor**, then **New query**.
2. Open the file `supabase/migrations/20261217000000_init.sql` from this repo. Copy everything and paste it into the editor.
3. Click **Run**. You should see "Success. No rows returned".
4. Check: left menu **Table Editor**. You should see `profiles`, `offers`, `decisions`. Each shows a green "RLS enabled" label.

## Step 3. Test that users cannot see each other's data
1. In **SQL Editor**, new query. Paste all of `scripts/test-rls.sql` and click **Run**.
2. Open the **Results/Messages** area. You should see lines starting with `PASS:` and no error. The test runs in a transaction and rolls back, so it leaves no data.
3. Optional live test with two real throw-away users (needs the keys from Step 6, put them in `.env.local`):
   ```powershell
   npm run test:rls
   ```

## Step 4. Get the Google OAuth client
1. Go to https://console.cloud.google.com and sign in. Click the project picker at the top, then **New project**. Name it `offer-lens`. Create it.
2. Left menu **APIs & Services**, then **OAuth consent screen** (or **Google Auth Platform**). Click **Get started**.
   - App name: `Offer Lens`. Support email: yours.
   - Audience: **External**. Contact email: yours. Accept the policy and **Create**.
   - Leave it in **Testing** mode only while building. Before judging, open **Audience** and click **Publish app** so any Google user can sign in (judges are not on your test-user list). Basic sign-in scopes (email, profile) do not need Google review.
3. Left menu **Clients**, then **Create client**.
   - Application type: **Web application**. Name: `Offer Lens web`.
   - **Authorised JavaScript origins**: add `http://localhost:3000` and your Vercel URL (for example `https://offer-lens.vercel.app`).
   - **Authorised redirect URIs**: add exactly the **Callback URL** shown in Supabase (Step 5). It looks like `https://<your-project-ref>.supabase.co/auth/v1/callback`.
4. Click **Create**. Copy the **Client ID** and **Client secret**. Keep them private.

## Step 5. Turn on Google and email sign-in in Supabase
1. In Supabase: **Authentication** → **Sign In / Providers**.
2. **Google**: switch on. Paste Client ID and Client secret. Copy the **Callback URL** shown there into Google (Step 4.3). Click **Save**.
3. **Email**: leave on. Keep "Confirm email" on. Magic link works with the built-in mailer (free, limited to a few emails per hour, enough for a demo).
4. **Authentication** → **URL Configuration**:
   - **Site URL**: your Vercel URL (for example `https://offer-lens.vercel.app`).
   - **Redirect URLs**: add all of these:
     - `http://localhost:3000/auth/callback`
     - `https://offer-lens.vercel.app/auth/callback` (use your real Vercel URL)
     - `https://*-<your-vercel-team>.vercel.app/auth/callback` (optional, for preview deployments)
5. Click **Save**.

## Step 6. Copy your keys
In Supabase: **Project Settings** (gear icon) → **API Keys** (or **API**).
- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY` (safe in the browser; RLS protects the data)
- **service_role / secret key** → `SUPABASE_SERVICE_ROLE_KEY` (**secret**, server only, never in the browser or the repo)

## Step 7. Add them locally
1. Copy `.env.example` to `.env.local` (this file is git-ignored).
2. Fill in the three Supabase values. Also set `CRON_SECRET` to any long random text (for example the output of `openssl rand -hex 24`).
3. Run `npm run dev`. Open http://localhost:3000. After your first analysis, "Save my offers" appears.

## Step 8. Add them on Vercel
1. Vercel dashboard → your project → **Settings** → **Environment Variables**.
2. Add the same four variables for **Production** and **Preview**. Do **not** prefix the secret ones with `NEXT_PUBLIC_`.
3. **Redeploy** (the security headers read the Supabase URL at build time).

## Step 9. Keep the free project awake during judging (Dec 19 – Jan 8)
Free Supabase projects pause after about 7 days with no activity. The repo already has a daily check: `vercel.json` calls `/api/keepalive` once a day, which runs one tiny query. Nothing else to do except:
1. Make sure `CRON_SECRET` is set on Vercel (Step 8). Vercel sends it automatically.
2. After deploying, Vercel dashboard → **Settings** → **Cron Jobs**: confirm `/api/keepalive` is listed. Click **Run** once; it should return `{"ok":true,"supabase":"alive"}`.
3. If the project ever shows "Paused": Supabase dashboard → **Restore project**.

## Check list before you submit
- [ ] `scripts/test-rls.sql` prints only PASS lines.
- [ ] Sign in with Google and with an email link both work on the live URL.
- [ ] A private window with **no** sign-in still completes a full run (guest mode).
- [ ] "Delete my data" removes your saved offers (check **Table Editor**).
- [ ] `npm run scan:secrets` says `clean`.
- [ ] Google consent screen is **Published**.

## Future work (not free, so not included)
- **Sign in with Apple**: needs a paid Apple Developer account (99 USD per year).
- **Phone / SMS login**: needs a paid SMS provider (for example Twilio).

## How the security works (short)
- Row Level Security is ON for every table. A user can only read, add, change or delete rows where `user_id` is their own id. Signed-out visitors have no table access.
- The service-role key is used in one place only: deleting an account (`app/api/account/delete`). It is never sent to the browser.
- Guest data stays in the browser (localStorage). Nothing is sent to Supabase unless the person signs in.
- Security headers (CSP, no framing, no sniffing), rate limits and request-size limits are in `lib/security/` and `next.config.ts`.
