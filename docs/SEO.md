# SEO: getting your portal found on Google

This guide shows how to make your class portal appear when someone searches for, say, *"CSE-26 Dhaka University portal"*. Everything is managed from **Admin → Platform Setup → Search engines (SEO)**, with no code changes.

---

## What search engines can (and can't) see

| Page | Visible to Google? | Why |
|---|---|---|
| Landing page `/` | **Yes** | Public. This is the page that ranks. |
| Login page `/login` | Yes | Public, low priority |
| Routine, announcements, exams, files, admin… | **No** | Behind sign-in, by design, so student data is never indexed |

So SEO for this portal means **making the landing page rank for your batch, department and university names**. You can't rank class content, and you shouldn't want to.

The app handles the technical parts automatically:
- `https://your-site/robots.txt` tells crawlers which pages are public.
- `https://your-site/sitemap.xml` lists the public pages.
- Title, description, keywords, canonical URL, Open Graph and X (Twitter) link previews, and structured data are all generated from Platform Setup.

---

## Step 1: Use your final address

Search engines remember the address they first indexed.

1. *(Recommended)* Add a custom domain in **Vercel → Settings → Domains**, e.g. `cse26.example.com`.
2. Set `NEXTAUTH_URL` in Vercel to that exact address and redeploy. The canonical URL, sitemap and robots.txt all use it.
3. Add the new domain to your Google OAuth client ([GOOGLE_CLOUD_SETUP.md, Part 3](./GOOGLE_CLOUD_SETUP.md#part-3-create-the-oauth-client-client-id-and-secret)).

## Step 2: Fill in the SEO section

Open **Admin → Platform Setup → Search engines (SEO)**:

| Field | Tips |
|---|---|
| **Allow search engines to list this site** | Keep it on. Turn it off while you're still testing; the site then tells search engines not to index anything. |
| **Search result title** | About 60 characters. Put the words people will search first, e.g. `CSE-26 Class Portal · Dhaka University`. Empty uses the portal name. |
| **Search result description** | About 155 characters that say what the site is and for whom. Google shows this under the title. |
| **Keywords** | Your batch code, department, university and common spellings (`DU`, `Dhaka University`). Google mostly ignores this field, but other search engines use it. |
| **Link preview image URL** | A 1200 × 630 image for WhatsApp, Facebook and X shares. Add it to `public/` in your fork (e.g. `/og-image.png`) or use an `https://` link. Empty uses the logo. |

Click **Save settings**.

## Step 3: Verify with Google Search Console

1. Open **https://search.google.com/search-console** → **Add property** → **URL prefix** → enter your site address (e.g. `https://cse26.example.com`).
2. Choose **HTML tag**. Google shows something like `<meta name="google-site-verification" content="abc123..." />`.
3. Copy it (the whole tag is fine) into **Google Search Console verification** in Platform Setup → **Save settings**.
4. Back in Search Console, click **Verify**.
5. Open **Sitemaps** → enter `sitemap.xml` → **Submit**.
6. Open **URL inspection** → enter your home page address → **Request indexing**.

Google usually shows a new site within a few days to a couple of weeks.

## Step 4: Bing (optional, also powers DuckDuckGo and Yahoo)

1. Open **https://www.bing.com/webmasters** → **Add a site**. You can **Import from Google Search Console** and skip the rest.
2. Or choose **HTML Meta Tag**, paste it into **Bing Webmaster verification** in Platform Setup, save, and click **Verify**.
3. Submit `https://your-site/sitemap.xml` under **Sitemaps**.

---

## Helping it rank

- **Get linked.** A link from your department page, university club site, Facebook group or GitHub profile does more than any setting.
- **Use the same name everywhere.** Keep the portal name, institution and search title consistent with how people talk about your batch.
- **Check the preview.** Paste your URL into WhatsApp or https://www.opengraph.xyz to see the title, description and image.
- **Check the details.** In Search Console, **Page indexing** shows whether Google indexed your home page, and **Performance** shows which searches find you.

## Troubleshooting

| Problem | Fix |
|---|---|
| Search Console says "verification meta tag not found" | Save Platform Setup, wait a minute (settings are cached for up to 60 seconds), and verify again. Check that the property address matches `NEXTAUTH_URL` exactly. |
| "Blocked by robots.txt" | **Allow search engines** is off in Platform Setup. |
| The wrong title or image shows in shares | WhatsApp and Facebook cache previews. Use the Facebook Sharing Debugger's **Scrape again**, or share the URL with `?v=2` appended. |
| Google shows the `vercel.app` address instead of your domain | Set `NEXTAUTH_URL` to the custom domain, redeploy, and add a Search Console property for the custom domain. |
