-- Run once before using V1.1. Preserves existing data.
begin;
alter table public.entries drop constraint entries_kind_check;
alter table public.entries add constraint entries_kind_check check (kind in ('milk','sleep','food','diaper','growth','todo','shopping','calendar','repeat','vitamin'));
-- Find the original time/list constraint by expression, not its generated name.
do $$ declare c record; begin
for c in select conname from pg_constraint where conrelid='public.entries'::regclass and contype='c' and pg_get_constraintdef(oid) like '%todo%' and pg_get_constraintdef(oid) like '%started_at%' loop
execute format('alter table public.entries drop constraint %I',c.conname);
end loop; end $$;
alter table public.entries add constraint entries_time_kind_v11 check ((kind in ('todo','shopping','repeat') and started_at is null and ended_at is null and char_length(trim(details))>0) or (kind not in ('todo','shopping','repeat') and started_at is not null));
-- Berlin household day, independent of device timezone. At most one active vitamin entry daily.
create unique index if not exists entries_vitamin_daily on public.entries(family_id, ((started_at at time zone 'Europe/Berlin')::date)) where kind='vitamin' and not deleted;
commit;
