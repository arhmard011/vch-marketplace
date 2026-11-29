# Vendors Connect Hub (VCH)
## 1. Supabase
1. supabase.com → New project. Open **SQL Editor**, paste all of `supabase/schema.sql`, click Run.
2. **Authentication → Providers → Email**: turn OFF "Confirm email" (vendors log in with WhatsApp number).
3. **Project Settings → API**: copy Project URL and anon key.
4. Sign up once at /join (any test shop), then in SQL Editor make yourself admin:
   `insert into admins select id from auth.users where email='2348XXXXXXXXX@vch.app';`
   Approve vendors with: `update vendors set status='approved' where vch_id=115;` (until the admin dashboard page is added).
## 2. Run locally
`cp .env.example .env.local` → fill values → `npm install` → `npm run dev` → http://localhost:3000
## 3. Deploy to Vercel
1. Push this folder to a GitHub repo.
2. vercel.com → Add New Project → import repo.
3. Add the 3 environment variables from `.env.example`. Deploy.
4. Supabase → Authentication → URL Configuration: set Site URL to your Vercel link.
