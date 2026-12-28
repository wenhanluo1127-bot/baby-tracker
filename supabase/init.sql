-- Baby Tracker V1.0. Run once in Supabase SQL Editor on the new project.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  invite_code uuid not null unique default gen_random_uuid(),
  owner_id uuid not null references auth.users(id)
);
create table public.family_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40)
);
create index family_members_family_idx on public.family_members(family_id);
create table public.entries (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  author_id uuid not null default auth.uid(),
  author_name text not null default '',
  kind text not null check (kind in ('milk','sleep','food','diaper','growth','todo','shopping')),
  started_at timestamptz,
  ended_at timestamptz,
  amount numeric check (amount is null or (amount >= 0 and amount <= 100000)),
  details text not null default '' check (char_length(details) <= 1000),
  done boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  version integer not null default 1,
  check ((kind in ('todo','shopping') and started_at is null and ended_at is null and char_length(trim(details)) > 0) or (kind not in ('todo','shopping') and started_at is not null)),
  check (ended_at is null or (kind = 'sleep' and ended_at >= started_at)),
  check (kind <> 'milk' or amount is not null)
);
create index entries_family_idx on public.entries(family_id,created_at);
create unique index entries_one_active_sleep on public.entries(family_id)
  where kind='sleep' and ended_at is null and deleted=false;

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.entries enable row level security;
revoke all on public.families,public.family_members,public.entries from public,anon,authenticated;
grant select (user_id,family_id,display_name) on public.family_members to authenticated;
grant select (id,name,owner_id) on public.families to authenticated;
grant select on public.entries to authenticated;
grant insert (id,family_id,kind,started_at,ended_at,amount,details,done) on public.entries to authenticated;
grant update (started_at,ended_at,amount,details,done,deleted) on public.entries to authenticated;

create function private.is_member(fid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.family_members m where m.family_id=fid and m.user_id=auth.uid());
$$;
revoke all on function private.is_member(uuid) from public,anon;
grant execute on function private.is_member(uuid) to authenticated;

create policy members_read_self on public.family_members for select to authenticated using (user_id=(select auth.uid()));
create policy family_read on public.families for select to authenticated using (private.is_member(id));
create policy entry_read on public.entries for select to authenticated using (private.is_member(family_id));
create policy entry_add on public.entries for insert to authenticated with check (private.is_member(family_id) and author_id=(select auth.uid()));
create policy entry_change on public.entries for update to authenticated using (private.is_member(family_id)) with check (private.is_member(family_id));

create function private.stamp_entry() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if TG_OP='INSERT' then
    new.author_id:=auth.uid();
    select m.display_name into new.author_name from public.family_members m where m.user_id=auth.uid() and m.family_id=new.family_id;
    if new.author_name is null then raise exception 'Not a family member'; end if;
    new.created_at:=now(); new.version:=1;
  else
    new.version:=old.version+1;
  end if;
  return new;
end; $$;
revoke all on function private.stamp_entry() from public,anon,authenticated;
create trigger stamp_entry before insert or update on public.entries for each row execute function private.stamp_entry();

create function public.create_family(p_name text,p_display text) returns uuid language plpgsql security definer set search_path = '' as $$
declare fid uuid; uid uuid:=auth.uid();
begin
  if uid is null then raise exception 'Login required'; end if;
  if exists(select 1 from public.family_members where user_id=uid) then raise exception 'Already in a family'; end if;
  insert into public.families(name,owner_id) values(trim(p_name),uid) returning id into fid;
  insert into public.family_members(user_id,family_id,display_name) values(uid,fid,trim(p_display));
  return fid;
end; $$;
create function public.join_family(p_code uuid,p_display text) returns uuid language plpgsql security definer set search_path = '' as $$
declare fid uuid; uid uuid:=auth.uid();
begin
  if uid is null then raise exception 'Login required'; end if;
  if exists(select 1 from public.family_members where user_id=uid) then raise exception 'Already in a family'; end if;
  select id into fid from public.families where invite_code=p_code;
  if fid is null then raise exception 'Invalid invitation'; end if;
  insert into public.family_members(user_id,family_id,display_name) values(uid,fid,trim(p_display));
  return fid;
end; $$;
create function public.family_invite(p_rotate boolean default false) returns uuid language plpgsql security definer set search_path = '' as $$
declare code uuid;
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  if p_rotate then
    update public.families f set invite_code=gen_random_uuid() where f.owner_id=auth.uid() returning f.invite_code into code;
  else
    select f.invite_code into code from public.families f where f.owner_id=auth.uid();
  end if;
  if code is null then raise exception 'Owner only'; end if;
  return code;
end; $$;
create function public.list_family_members() returns table(user_id uuid,display_name text,is_owner boolean) language sql stable security definer set search_path = '' as $$
  select m.user_id,m.display_name,m.user_id=f.owner_id
  from public.family_members m join public.families f on f.id=m.family_id
  where private.is_member(m.family_id);
$$;
create function public.remove_family_member(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or p_user=auth.uid() then raise exception 'Not permitted'; end if;
  delete from public.family_members m using public.families f where f.id=m.family_id and f.owner_id=auth.uid() and m.user_id=p_user;
end; $$;
revoke all on function public.create_family(text,text),public.join_family(uuid,text),public.family_invite(boolean),public.list_family_members(),public.remove_family_member(uuid) from public,anon,authenticated;
grant execute on function public.create_family(text,text),public.join_family(uuid,text),public.family_invite(boolean),public.list_family_members(),public.remove_family_member(uuid) to authenticated;
alter publication supabase_realtime add table public.entries;
commit;
