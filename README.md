# RoomSplit — Flatmate Expense & Meal Splitter PWA

Mobile-first PWA built with **React + Vite + Tailwind CSS + Supabase + Chart.js + jsPDF** for roommates sharing a flat.

## Features
- **Zero-clutter expense splitting**: Equal all, Select specific roommates, By meals (with guest meal attribution), or One member.
- **Realtime multi-phone sync**: Supabase PostgreSQL + Auth (Google / Email Magic Link) + Realtime channels + offline queue sync.
- **Settlement & UPI**: Simplifies debts to the minimum transfers, opens UPI apps (`upi://pay`), and lets Admin close/reopen months.
- **Reports**: Chart.js category doughnut & daily spend line charts, PDF export (`jsPDF`), CSV export, and WhatsApp share.
- **Installable PWA**: Full-screen mobile app experience on Android & iPhone with offline caching.

---

## Step-by-Step Setup: Supabase + GitHub + Vercel + Mobile

### 1. Create Free Supabase Database
1. Go to [Supabase](https://supabase.com/) and create a **New Project**.
2. Open **SQL Editor**, paste the entire contents of `supabase/migrations/001_init.sql`, and click **Run**.
3. Go to **Authentication → Providers** and enable **Email** (Magic Link) and/or **Google**.
4. Under **Authentication → URL Configuration**, add your Vercel URL (e.g. `https://roomsplit.vercel.app`) to **Site URL** and **Redirect URLs**.
5. Under **Project Settings → API**, copy your **Project URL** and **anon public key**.

### 2. Push to GitHub
```bash
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git branch -M main
git push -u origin main
```

### 3. Deploy Free on Vercel
1. Go to [Vercel](https://vercel.com/) → **Add New → Project** → import your GitHub repo.
2. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
3. Click **Deploy** (uses `vercel.json` + `npm run build`).

### 4. Install on Mobile
- **Android (Chrome)**: Open your `https://...vercel.app` link → tap **Install** (or `⋮ → Install app`).
- **iPhone (Safari)**: Open the link in **Safari** → **Share** → **Add to Home Screen**.
- First roommate signs in → creates the room & shares the **Invite Code** from Settings → other roommates sign in and tap **Join with Code**.

---

## Local Development & Tests
```bash
cp .env.example .env   # optional: omit .env to run in local offline mode
npm install
npm test
npm run dev
```
