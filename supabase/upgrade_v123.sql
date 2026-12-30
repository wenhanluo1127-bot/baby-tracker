begin;
do $$ declare c record; begin
for c in select conname from pg_constraint where conrelid='public.entries'::regclass and contype='c' and pg_get_constraintdef(oid) like '%ended_at%' and pg_get_constraintdef(oid) like '%sleep%' and pg_get_constraintdef(oid) like '%started_at%' loop
execute format('alter table public.entries drop constraint %I',c.conname);
end loop; end $$;
alter table public.entries add constraint entries_end_kind_v123 check (ended_at is null or (kind in ('sleep','calendar') and started_at is not null and ended_at>=started_at));
commit;
