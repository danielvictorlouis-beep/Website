# Putting danielvictorlouis.com online

About 30–45 minutes, once. After this you only ever use the dashboard.

You'll make three free accounts. Use the same Google account for all three to keep it simple.

---

## 1. Sanity — where your photos and text live (5 min)

1. Go to **sanity.io/manage** and sign in with Google.
2. Click **Create new project**. Name it `Daniel Victor Louis`. If it asks about a dataset, keep **production** and choose **Public**.
3. On the project page, copy the **Project ID** (8 letters and numbers, near the top). Keep it handy.
4. Open the **API** tab → **CORS origins** → **Add CORS origin**:
   - `https://danielvictorlouis.com` — tick **Allow credentials** → Save
   - `https://www.danielvictorlouis.com` — tick **Allow credentials** → Save
   (You'll add one more in step 3.)

## 2. GitHub — where the code lives (5 min)

1. Go to **github.com**, sign up / sign in.
2. Click **+** (top right) → **New repository**. Name it `danielvictorlouis`. Keep it **Private**. Click **Create repository**.
3. On the next page click **uploading an existing file**.
4. Unzip `danielvictorlouis-site.zip`, open the folder, select **everything inside it** (including the `app`, `components`, `lib`, `sanity` folders) and drag it all into the browser window.
5. Click **Commit changes**.

## 3. Vercel — puts the site on the internet (5 min)

1. Go to **vercel.com** → **Sign up** → **Continue with GitHub**.
2. Click **Add New → Project**, find `danielvictorlouis`, click **Import**.
3. Open **Environment Variables** and add two:
   - Name `NEXT_PUBLIC_SANITY_PROJECT_ID` → Value: your Project ID from step 1
   - Name `NEXT_PUBLIC_SANITY_DATASET` → Value: `production`
4. Click **Deploy**. In about two minutes you get a live link like `danielvictorlouis.vercel.app`.
5. Back in Sanity → **API → CORS origins**, add that `https://….vercel.app` address too, with **Allow credentials** ticked.

## 4. Connect your domain (10 min, then up to a few hours to switch over)

1. In Vercel, open the project → **Settings → Domains** → type `danielvictorlouis.com` → **Add**. Accept adding `www` too.
2. Vercel shows you DNS records to set (usually an **A record** and a **CNAME for www**).
3. Log in where you bought the domain → find **DNS** / **Advanced DNS** for danielvictorlouis.com → delete any existing "parking" records → add exactly the records Vercel shows.
4. Wait. Vercel turns the domain green when it's connected (often 10–30 minutes, sometimes longer). HTTPS is set up for you.
5. Make sure **auto-renew** is on for the domain.

---

## Using the dashboard

Go to **danielvictorlouis.com/admin** (or the vercel.app link + `/admin`) and sign in with the same Google account.

- **Projects** → Create → fill in Client, Title, Year, Categories, Role, Context, Description → click **Generate** next to Web address → add a **Cover image** and drag photos into **Gallery** → **Publish**.
  It appears in the Ring, Stack, List and Work table automatically.
- **Polaroids** → upload each scan with its caption.
- **Shop** → add products. Set Status to **Available** and paste a Stripe or Shopify payment link into **Buy link** and the Buy button goes live.
- **Site settings** → your tagline, About text, clients, email, Instagram, and **Button labels** (rename Ring, Stack, List, Polaroid, Shop, Work, About).
- **Order** fields: lower numbers come first.

Changes show on the site within about a minute.

### Photos
Upload the full-resolution originals. Nothing is cropped or reshaped: every photo is shown at its own proportions, sized sharply for each screen, and clicking a photo on a project page opens the original file at full resolution. (The Stack view's diagonal tilt is the only visual effect, and it's on the preview only.)

### To invite someone else to edit
Sanity → your project → **Members** → Invite.
