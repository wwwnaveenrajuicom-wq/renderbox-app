# RenderBox

Creative workflow platform for videographers, editors and PR/marketing teams, with a private owner analytics dashboard. Plain HTML/CSS/JS, no build step.

Files: `index.html`, `styles.css`, `app.js`, `supabase-config.js`, `README.md`.

## Run locally
`npx serve .` then open the URL (or open `index.html`). Use `localhost` or `https`: password hashing needs the browser's crypto API.

## Owner login (hidden dashboard)
There is no Admin/Owner link anywhere in the UI. Sign in on the normal login screen with:

- Email: `owner@renderbox.io`
- Password: `RenderOwner@2026`

Regular accounts always go to Role Selection and cannot reach the dashboard.

### Change the owner email / password
1. Open `supabase-config.js` and set `OWNER_EMAIL`.
2. Generate a hash of your new password: open the browser console on any page and run
   `crypto.subtle.digest('SHA-256',new TextEncoder().encode('YourNewPassword')).then(b=>console.log([...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')))`
3. Paste the output into `OWNER_PASSWORD_SHA256`.
4. If you use Supabase, also change the email inside the SQL policies below, and set the password in Supabase Auth instead.

### Security: read this
- **Local demo mode is not real security.** Everything runs in the browser, so someone who reads the source can see the owner hash and bypass the UI. Use it for demos only.
- **Supabase mode is real security.** Analytics rows are protected by Row-Level Security, so only the signed-in owner email can read them, no matter what the front end does.
- Owner and demo-user activity: owner clicks are never tracked.

## Local demo mode
With no Supabase keys, accounts and analytics live in `localStorage`. Every visit, signup, login, role pick and button click you make updates the Owner dashboard live. "Reset Demo Data" clears the events.

## Connect Supabase (live, multi-user)
1. Create a free project at supabase.com.
2. In **SQL Editor**, run:

```sql
create table public.analytics_events (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  type text not null,
  user_email text not null default 'anonymous',
  detail jsonb not null default '{}'
);
alter table public.analytics_events enable row level security;

create policy "anyone can insert" on public.analytics_events
  for insert to anon, authenticated with check (true);

create policy "owner can read" on public.analytics_events
  for select to authenticated using ((auth.jwt() ->> 'email') = 'owner@renderbox.io');

create policy "owner can delete" on public.analytics_events
  for delete to authenticated using ((auth.jwt() ->> 'email') = 'owner@renderbox.io');
```

3. **Authentication > Users > Add user**: create `owner@renderbox.io` with your chosen password (tick "Auto confirm"). Do this first so nobody else can register that email.
4. **Authentication > Providers > Email**: keep "Confirm email" on for creators.
5. **Project Settings > API**: copy the Project URL and `anon public` key into `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `supabase-config.js`. The anon key is safe to publish; RLS protects the data.
6. Reload. Login and signup now use Supabase Auth, and events are written to `analytics_events`.

## Deploy free
- **Netlify:** drag this folder onto app.netlify.com/drop.
- **Vercel:** push to GitHub, import the repo at vercel.com/new, Framework "Other", no build command. Or run `npx vercel --prod`.

## Notes
- The sample video streams from a public URL. Use "Load your own video" for local files.
- Proxy compression, tracking links and the 4K download are simulated. Connect Supabase Storage or another CDN plus server-side transcoding (ffmpeg, Mux, Cloudflare Stream) for real files.
