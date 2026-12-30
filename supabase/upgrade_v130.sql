begin;
create table public.push_devices (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 endpoint text not null unique,
 subscription jsonb not null,
 prefs jsonb not null default '{"milk":true,"sleep":true,"vitamin":true,"calendar":true,"todo":true,"shopping":true,"message":true,"quiet":true,"delay":30}',
 created_at timestamptz not null default now(),
 check (length(endpoint)<2048 and endpoint ~ '^https://([a-z0-9-]+[.])*push[.]apple[.]com/'),
 check (subscription->>'endpoint'=endpoint)
);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from anon,authenticated;
grant select,insert,update,delete on public.push_devices to authenticated;
create policy push_own on public.push_devices for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create table public.push_sent(device_id uuid references public.push_devices(id) on delete cascade, event_key text not null, created_at timestamptz default now(), primary key(device_id,event_key));
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon,authenticated;
commit;
