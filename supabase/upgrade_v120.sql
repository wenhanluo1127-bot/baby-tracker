-- V1.2.0: private family photo storage. Run once after V1.1.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('baby-photos','baby-photos',false,20971520,array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict(id) do nothing;
do $$ begin
 if exists(select 1 from storage.buckets where id='baby-photos' and public) then raise exception 'Photo bucket must be private'; end if;
end $$;
create table public.baby_photos(
 id uuid primary key,
 family_id uuid not null references public.families(id) on delete cascade,
 object_path text not null unique,
 author_id uuid not null default auth.uid(),
 captured_at timestamptz not null default now(),
 caption text not null default '' check(char_length(caption)<=500),
 bytes bigint not null check(bytes>0 and bytes<=20971520),
 mime text not null check(mime in ('image/jpeg','image/png','image/webp','image/heic','image/heif')),
 created_at timestamptz not null default now(),
 check(object_path=family_id::text||'/'||id::text)
);
create index baby_photos_family_date on public.baby_photos(family_id,captured_at desc);
alter table public.baby_photos enable row level security;
revoke all on public.baby_photos from public,anon,authenticated;
grant select,delete on public.baby_photos to authenticated;
grant insert(id,family_id,object_path,captured_at,caption,bytes,mime) on public.baby_photos to authenticated;
grant update(caption,captured_at) on public.baby_photos to authenticated;
create policy photo_read on public.baby_photos for select to authenticated using(private.is_member(family_id));
create policy photo_insert on public.baby_photos for insert to authenticated with check(private.is_member(family_id) and author_id=auth.uid());
create policy photo_edit on public.baby_photos for update to authenticated using(private.is_member(family_id)) with check(private.is_member(family_id));
create policy photo_delete on public.baby_photos for delete to authenticated using(private.is_member(family_id));
-- Object names are family UUID / photo UUID. Membership is checked on every request.
create policy family_photo_object_read on storage.objects for select to authenticated using(bucket_id='baby-photos' and exists(select 1 from public.baby_photos p where p.object_path=name and private.is_member(p.family_id)));
create policy family_photo_object_insert on storage.objects for insert to authenticated with check(bucket_id='baby-photos' and exists(select 1 from public.baby_photos p where p.object_path=name and p.author_id=auth.uid() and private.is_member(p.family_id)));
create policy family_photo_object_delete on storage.objects for delete to authenticated using(bucket_id='baby-photos' and exists(select 1 from public.baby_photos p where p.object_path=name and private.is_member(p.family_id)));
commit;
