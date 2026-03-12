## Vibe — Virtual Outfit Mixer

High-end fashion-inspired UI for composing outfits in layers.

- **Next.js (App Router) + TypeScript**
- **Tailwind CSS**
- **Lucide icons** (`lucide-react`)
- **Framer Motion**
- **dnd-kit** (drag & drop)
- **remove.bg** (background removal)
- **Supabase** (auth + save looks)

## Getting Started

Install deps (already installed if you just scaffolded the project), then run the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The main UI lives in:

- `src/app/page.tsx`
- `src/components/OutfitStudio.tsx`

Fonts are loaded via `next/font` (Instrument Sans + Cormorant Garamond).

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

- `REMOVE_BG_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Supabase schema (SQL)

Create a table to store saved looks:

```sql
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.outfits enable row level security;

create policy "outfits: read own"
on public.outfits for select
using (auth.uid() = user_id);

create policy "outfits: insert own"
on public.outfits for insert
with check (auth.uid() = user_id);

create policy "outfits: delete own"
on public.outfits for delete
using (auth.uid() = user_id);
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
