-- Avatar update: run once in Supabase > SQL Editor
alter table profiles add column if not exists avatar jsonb, add column if not exists show_avatar boolean not null default false;
create or replace function set_avatar(p_avatar jsonb,p_show boolean) returns void language plpgsql security definer set search_path=public as $$ begin
 update profiles set avatar=p_avatar,show_avatar=p_show where id=auth.uid(); end $$;
create or replace function campus() returns json language plpgsql security definer set search_path=public as $$ declare inside boolean; begin
 select exists(select 1 from presence where id=auth.uid() and at>now()-interval '2 minutes') into inside;
 return json_build_object(
  'count',(select count(*) from presence where at>now()-interval '2 minutes'),
  'people',coalesce((select json_agg(x) from (
    select round(s.lat::numeric,4) lat,round(s.lng::numeric,4) lng,
     case when p.public or (exists(select 1 from friends where a=auth.uid() and b=p.id) and exists(select 1 from friends where a=p.id and b=auth.uid())) then p.name end as name,
     case when p.show_avatar or p.public or (exists(select 1 from friends where a=auth.uid() and b=p.id) and exists(select 1 from friends where a=p.id and b=auth.uid())) then p.avatar end as avatar
    from presence s join profiles p using(id)
    where inside and s.id<>auth.uid() and s.at>now()-interval '2 minutes' order by random()) x),'[]'::json)); end $$;
revoke execute on function set_avatar(jsonb,boolean) from public, anon;
grant execute on function set_avatar(jsonb,boolean) to authenticated;
