# Performance: caching, Neon & Postgres tuning

The portal is built to feel instant on free-tier hosting. This page explains what's already optimized, the three settings that make the biggest difference, and a Postgres tuning checklist for Neon.

---

## What's already built in

### Page generation
| Page | How it's served |
|---|---|
| Landing `/`, login `/login`, `robots.txt`, `sitemap.xml`, app manifest | **Pre-rendered** and served from Vercel's CDN. They never touch the database on a visit, so they're instant even while Neon is asleep. They refresh every 5 minutes, and immediately when Platform Setup is saved. |
| Signed-in pages (dashboard, routine, admin…) | Rendered per request, with cached data (below) |

### Caching layers
A signed-in request passes through up to five caches before it reaches Postgres:

| Layer | Where | What it does | You need to… |
|---|---|---|---|
| **1. Browser data cache** | SWR + IndexedDB (`src/lib/persistent-cache.ts`) | Pages show the last data instantly, then refresh in the background. Data survives app restarts. | Nothing |
| **2. Offline service worker** | `public/sw.js` (generated) | Serves recently viewed pages and API responses when offline or on slow networks | Nothing |
| **3. HTTP caching** | `next.config.mjs` headers + ETags (`src/lib/etag.ts`) | Static files cached for a year; unchanged API data returns `304 Not Modified` with no body | Nothing |
| **4. Server response cache** | `src/lib/cache.ts` | Routine (24 h), announcements, exams, files, polls and study groups are cached, and cleared the moment an admin changes them. Invalidation uses `SCAN`, never `KEYS`, so Redis doesn't block. | **Add Upstash** (below). Without it, each Vercel instance keeps its own small memory cache. |
| **5. Settings cache** | Next.js data cache (`unstable_cache` in `src/lib/app-settings.ts`) | Branding, access and routine rules are shared by every instance and read once per request | Nothing |

### Query & index work
- **One query per page load for the user:** the signed-in layouts get the fresh role and the unread-notification count in a single database round trip.
- **Archived semesters are filtered out** of every routine, exam and study-group list, so queries only touch the current semester.
- **Slim payloads:** announcements load only the course fields the card shows, and the notifications page loads the newest 100.
- **Batched writes:** skipping or unskipping a week rewrites only the weeks whose numbering changed, in one transaction.
- **Parallel reads:** the resources page queries course and category folders at the same time.
- **Indexes for every hot query:** routine by day and group; overrides by date; announcements by publish date; exams by date; notifications by user, read state and date; newest-first polls, study groups and files; plus every foreign key.

---

## The three settings that matter most

### 1. Run Vercel in the same region as Neon

Every signed-in page makes database round trips. If Vercel runs in Washington and Neon in Singapore, each trip adds about 200 ms.

1. Find your Neon region: **Neon Console → your project → Settings → General** (e.g. *AWS Asia Pacific 1 (Singapore)*).
2. In **Vercel → Project → Settings → Functions → Function Region**, choose the matching region:

   | Neon region | Vercel region |
   |---|---|
   | AWS US East 1 (N. Virginia) | `iad1` Washington, D.C. |
   | AWS US East 2 (Ohio) | `cle1` Cleveland |
   | AWS US West 2 (Oregon) | `pdx1` Portland |
   | AWS Europe Central 1 (Frankfurt) | `fra1` Frankfurt |
   | AWS Europe West 2 (London) | `lhr1` London |
   | AWS Asia Pacific 1 (Singapore) | `sin1` Singapore |
   | AWS Asia Pacific 2 (Sydney) | `syd1` Sydney |
   | AWS South America East 1 (São Paulo) | `gru1` São Paulo |

3. Redeploy.

Pick the Neon region closest to your students **when you create the project**. Moving regions later means creating a new project and copying the data.

### 2. Turn on Upstash Redis (free)

With Neon this matters twice over: cached pages don't query the database at all, so the compute stays asleep and nobody waits for it to wake.

1. Go to **https://console.upstash.com** → **Create Database** → type **Redis**. Pick the **same region** as Neon and Vercel, and keep the free plan.
2. Open the database → **REST API** section → copy **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN** into Vercel.
3. *(Optional, for instant live updates)* Same database → **Connect** → **ioredis** → copy the `rediss://…` URL into `REDIS_URL`.
4. Redeploy.

Every Vercel instance now shares one cache: a routine loaded by one student is served from memory to the rest of the class until an admin changes it.

### 3. Use the pooled connection string

`DATABASE_URL` must be Neon's **pooled** string (host contains `-pooler`). Serverless functions open many short connections; the pooler shares a few real ones. The app automatically adds `pgbouncer=true` and a 15-second connection timeout, which is enough for the compute to wake. `DIRECT_URL` (unpooled) is only used by Prisma command-line tools.

---

## Neon tuning checklist

### ☐ Understand scale-to-zero
On the free plan, the compute **suspends after about 5 minutes without queries** and wakes on the next query, typically in well under a second. Pre-rendered public pages and the Redis cache mean most visitors never trigger a wake-up.

On a paid plan you can raise the suspend delay or disable it (**Neon → Branches → main → Compute → Edit → Scale to zero**) if even the occasional first-click delay matters.

### ☐ Size the compute
**Neon → Branches → main → Compute** shows the compute size. The free plan's smallest compute handles a class comfortably. For a whole department, enable **autoscaling** (paid) so it grows during busy periods, like results day, and shrinks back afterwards.

### ☐ Watch usage and limits
**Neon Console → Usage** shows storage and compute hours. The free plan caps both; check **https://neon.tech/pricing** for current numbers. Scale-to-zero is what keeps compute hours low, so don't leave a script polling the database.

### ☐ Make sure the indexes exist
`setup.sql` creates all of them. **Database created with an older setup file?** Run [`database/performance-indexes.sql`](../database/performance-indexes.sql) once in the SQL Editor. It's safe to rerun.

### ☐ Find slow queries
Neon supports `pg_stat_statements`. In the SQL Editor:

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- Slowest queries on average
SELECT round(mean_exec_time::numeric, 1) AS avg_ms, calls, left(query, 120) AS query
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 15;
```

For anything above ~100 ms average, run it with `EXPLAIN (ANALYZE, BUFFERS)`. A `Seq Scan` on a large table means an index is missing. **Neon → Monitoring** also graphs connections, CPU and cache hit rate; a hit rate below ~99% means the compute needs more memory.

### ☐ Keep tables small
- **Semester transition** (Settings) archives last semester's routines, exams and study groups; all lists skip archived rows.
- **Cleanup**: `POST /api/v1/admin/cleanup` permanently deletes archived records older than 60 days. Call it as the super admin, or with `Authorization: Bearer <CRON_SECRET>`, once a semester.
- Notifications grow forever. Once a year, trim them in the SQL Editor:
  `DELETE FROM notifications WHERE "isRead" AND "createdAt" < now() - interval '180 days';`
- Autovacuum is on by default on Neon. Don't disable it.

### ☐ Branch before big changes
Before a semester transition or schema change, create a branch in **Neon → Branches → Create branch**. It's an instant copy you can restore from ([DATABASE.md](./DATABASE.md#backups--safe-changes-with-neon-branches)).

---

## Measuring

- **Vercel → Observability / Speed Insights** (already wired in): real user load times per page.
- **Browser DevTools → Network**: repeat visits should show `304` for API calls, and `(ServiceWorker)` or `(disk cache)` for assets. The landing page HTML should come back with an `x-vercel-cache: HIT` header.
- **Upstash console → Data Browser / Metrics**: keys such as `routine:*` and `announcements:*` appearing, with a healthy hit rate, means the server cache is working.
- **Neon → Monitoring**: the compute should spend most quiet hours suspended, and the connection count should stay low thanks to the pooler.
