# VCH Beginner Guide (follow in order, do not skip)
You need: a laptop/PC (Windows or Mac) and internet. Go slowly. If any step gives an error, STOP and send me the exact error text.

## PART A: Install tools (one time, ~15 minutes)
1. **Node.js**: go to nodejs.org, download the **LTS** version, install it (keep clicking Next).
2. **VS Code** (your code editor): go to code.visualstudio.com, download and install.
3. **Unzip** `vch-website.zip` (right-click → Extract All). Move the `vch` folder to your Desktop.
4. Open VS Code → **File → Open Folder** → choose the `vch` folder.
5. In VS Code open the terminal: **Terminal → New Terminal**. A black/white box opens at the bottom. This is where you type commands.
6. Type `node -v` and press Enter. If you see a number like v20.x.x, it worked.

## PART B: Set up Supabase (your database) (~15 minutes)
1. Go to supabase.com → Sign up → **New project**. Name: `vch`. Create a strong database password and SAVE it. Choose the region closest to Nigeria (e.g. Europe/Frankfurt). Wait 2 minutes.
2. Left menu → **SQL Editor** → **New query**.
3. In VS Code open `supabase/schema.sql`, press Ctrl+A, Ctrl+C. Paste in Supabase (Ctrl+V). Click **Run**. You must see "Success". (If you see an error, send it to me.)
4. Left menu → **Authentication → Sign In / Providers → Email**. Turn **OFF** "Confirm email". Click Save.
5. Left menu → **Project Settings → API**. Copy two things: **Project URL** and the **anon public** key.

## PART C: Connect the website to Supabase
1. In VS Code, find `.env.example`. Right-click → Copy, then Paste, and rename the copy to `.env.local` (exactly).
2. Open `.env.local` and fill:
   - `NEXT_PUBLIC_SUPABASE_URL=` your Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY=` your anon key
   - `NEXT_PUBLIC_ADMIN_WHATSAPP=` your number like `2348012345678` (no + and no spaces)
3. Save (Ctrl+S).

## PART D: Run it on your computer
1. In the VS Code terminal type: `npm install` and press Enter. Wait until it finishes (a few minutes).
2. Type: `npm run dev` and press Enter.
3. Open your browser at **http://localhost:3000**. You should see the VCH homepage.
4. To stop it later: click the terminal and press Ctrl+C.

## PART E: Test the full flow (very important)
1. Go to **/join**, register a test shop (use your own number and any VCH ID like 1).
2. Back in Supabase → **SQL Editor**, run (change the ID if needed):
   `update vendors set status='approved' where vch_id=1;`
3. Go to **/login**, log in with your WhatsApp number + password. You land on the dashboard.
4. Shop Settings: add a photo and bio → Save. My Products: Add product → check "1/20 slots".
5. Open the homepage: your shop and product should appear. Click "Order on WhatsApp" and confirm the message is pre-filled.

## PART F: Make yourself admin (needed for the next step)
In Supabase SQL Editor run (replace with YOUR number in 234 format):
`insert into admins select id from auth.users where email='2348012345678@vch.app';`

## PART G: Put it online (Vercel)
1. Create an account at github.com. Click **New repository** → name `vch` → Create.
2. Easiest way: in the repo page click **uploading an existing file**, drag all files from your `vch` folder EXCEPT `.env.local` and `node_modules`. Click Commit.
3. Go to vercel.com → sign in with GitHub → **Add New → Project** → choose `vch` → under **Environment Variables** add the same 3 values from `.env.local` → **Deploy**.
4. After deploy you get a link like `vch.vercel.app`. In Supabase → **Authentication → URL Configuration**, set **Site URL** to that link. Done!

**Never share your `.env.local` file or database password publicly.**
