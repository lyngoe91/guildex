# GuildEx ⚔️

A player-driven economy game web app where a **Dungeon Master** controls the economy and **players** buy, sell, and compete in a live marketplace.

## Concept

- Every player is assigned **one unique product** to craft and sell
- Each product is composed of **3 raw materials**
- Manufacturing cost = `material_base_price × modifier` (summed across all 3)
- Players control their **selling price** (and therefore their profit margin)
- The **Dungeon Master** can trigger shortages/surpluses by adjusting material modifiers — causing chaos in the economy
- All price changes are **real-time** via Supabase Realtime

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) |
| Backend / DB | [Supabase](https://supabase.com/) (Postgres + Auth + Realtime) |
| Deployment | [Vercel](https://vercel.com/) |

## Setup

### 1. Clone & install

```bash
git clone https://github.com/lyngoe91/guildex.git
cd guildex
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com/) and create a new project
2. In the **SQL Editor**, run the full contents of [`supabase/schema.sql`](supabase/schema.sql)
   - This creates all tables, Row Level Security policies, the auto-profile trigger, and seed data

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in your Supabase project URL and anon key (found in **Settings → API**):

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/lyngoe91/guildex)

Add the two environment variables in the Vercel dashboard and deploy.

## Designating a Dungeon Master

After a user signs up, open the Supabase dashboard → Table Editor → `profiles` and set `is_dm = true` for the DM's row. That user will then see the **DM Panel** link in the navigation.

## Game Flow

```
Player signs up → assigned random product
Player sees: product name, 3 materials, manufacturing cost
Player sets selling price (profit = price − cost)
Player lists item on marketplace
Other players browse marketplace and buy
DM adjusts material modifiers → manufacturing costs shift
Players adapt their prices → economy evolves
```

## Database Schema

```
materials        products          profiles          listings
─────────        ────────          ────────          ────────
id               id                id (auth.uid)     id
name             name              username          player_id
base_price       material_1_id     product_id        product_id
modifier         material_2_id     is_dm             price
created_at       material_3_id     created_at        quantity
                 created_at                          is_active
                                                     created_at
```

## Project Structure

```
src/
  app/
    page.tsx                  ← Landing page
    auth/
      login/page.tsx          ← Sign-in
      signup/page.tsx         ← Sign-up
    dashboard/
      page.tsx                ← Player dashboard (server)
      PlayerDashboardClient.tsx ← Real-time client component
    marketplace/
      page.tsx                ← Marketplace (server)
      MarketplaceClient.tsx   ← Real-time client component
    dm/
      page.tsx                ← DM panel (server, DM-only)
      DMPanelClient.tsx       ← Economy controls
    api/auth/callback/
      route.ts                ← Supabase auth callback
  components/
    Nav.tsx                   ← Shared navigation
  lib/supabase/
    client.ts                 ← Browser Supabase client
    server.ts                 ← Server Supabase client
    middleware.ts             ← Auth session middleware
  types/
    database.ts               ← TypeScript types
  middleware.ts               ← Route protection
supabase/
  schema.sql                  ← Full DB schema + seed data
```
