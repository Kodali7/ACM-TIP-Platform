-- Run once in the Supabase SQL editor for a fresh TIP project.
create table if not exists public.tip_state (
  id integer primary key check(id=1),
  revision bigint not null default 0,
  body jsonb not null
);
create table if not exists public.tip_mail (
  id text primary key,
  created_at timestamptz not null default now()
);
create table if not exists public.tip_runs (
  id text primary key,
  created_at timestamptz not null default now()
);
alter table public.tip_state enable row level security;
alter table public.tip_mail enable row level security;
alter table public.tip_runs enable row level security;
revoke all on public.tip_state,public.tip_mail,public.tip_runs from public,anon,authenticated;
grant all on public.tip_state,public.tip_mail,public.tip_runs to service_role;
insert into public.tip_state(id,body) values(1,'{"term":"Spring 2027","people":[],"weeks":[],"drafts":[],"entries":[],"progress":[],"attendance":{},"limits":[80,60]}') on conflict do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('tip-private','tip-private',false,12582912,array['image/webp','application/pdf'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
