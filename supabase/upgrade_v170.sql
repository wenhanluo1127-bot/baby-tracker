begin;
create table if not exists public.knowledge_progress (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 card_id text not null check (char_length(card_id) between 1 and 40),
 known_at timestamptz not null default now(),
 review_count integer not null default 1 check (review_count >= 1),
 primary key(user_id,card_id)
);
alter table public.knowledge_progress enable row level security;
revoke all on public.knowledge_progress from public,anon,authenticated;
grant select,insert,update,delete on public.knowledge_progress to authenticated;
drop policy if exists knowledge_own on public.knowledge_progress;
create policy knowledge_own on public.knowledge_progress for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
commit;