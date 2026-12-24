-- Run once in Supabase > SQL Editor
create table profiles(id uuid primary key references auth.users on delete cascade,name text,public boolean not null default false,sharing boolean not null default true,code text unique not null default substr(md5(gen_random_uuid()::text),1,8));
create table presence(id uuid primary key references profiles on delete cascade,lat float8,lng float8,at timestamptz not null default now());
create table friends(a uuid references profiles on delete cascade,b uuid references profiles on delete cascade,primary key(a,b));
-- No policies: the app can reach data only through the functions below
alter table profiles enable row level security;
alter table presence enable row level security;
alter table friends enable row level security;
create function me() returns json language plpgsql security definer set search_path=public as $$ begin
 insert into profiles(id,name) values(auth.uid(),coalesce(auth.jwt()->'user_metadata'->>'full_name','Student')) on conflict do nothing;
 return (select row_to_json(p) from profiles p where id=auth.uid()); end $$;
create function set_prefs(p_public boolean,p_sharing boolean) returns void language plpgsql security definer set search_path=public as $$ begin
 update profiles set public=p_public,sharing=p_sharing where id=auth.uid();
 if not p_sharing then delete from presence where id=auth.uid(); end if; end $$;
create function add_friend(p_code text) returns boolean language plpgsql security definer set search_path=public as $$ declare t uuid; begin
 select id into t from profiles where code=lower(p_code) and id<>auth.uid();
 if t is null then return false; end if;
 insert into friends values(auth.uid(),t) on conflict do nothing; return true; end $$;
create function leave() returns void language plpgsql security definer set search_path=public as $$ begin delete from presence where id=auth.uid(); end $$;
create function ping(p_lat float8,p_lng float8) returns void language plpgsql security definer set search_path=public as $$ begin
 if polygon '((74.2963933,31.5076173),(74.296109,31.5079374),(74.2958837,31.5082255),(74.2955458,31.5085914),(74.2952534,31.508939),(74.2937339,31.508596),(74.2937135,31.5087361),(74.2936287,31.5088487),(74.2935277,31.5089544),(74.2927196,31.5093686),(74.2927124,31.5095529),(74.292214,31.5098931),(74.2935969,31.5107115),(74.2927917,31.5115368),(74.2930811,31.5117849),(74.2935316,31.5117168),(74.293848,31.5116325),(74.2943173,31.511444),(74.2946915,31.5110204),(74.2949054,31.5108041),(74.2952913,31.5106959),(74.2957954,31.510715),(74.2962459,31.5107794),(74.2965677,31.5106173),(74.2966562,31.5104493),(74.2967809,31.5103219),(74.2968326,31.5101644),(74.2966599,31.5099622),(74.2968498,31.5095363),(74.296977,31.5095567),(74.2974938,31.5090135),(74.2970183,31.5088407),(74.2975762,31.5082004),(74.2963933,31.5076173))' @> point(p_lng,p_lat) and (select sharing from profiles where id=auth.uid()) then
  insert into presence values(auth.uid(),p_lat,p_lng,now()) on conflict(id) do update set lat=p_lat,lng=p_lng,at=now();
 else delete from presence where id=auth.uid(); end if; end $$;
create function campus() returns json language plpgsql security definer set search_path=public as $$ declare inside boolean; begin
 select exists(select 1 from presence where id=auth.uid() and at>now()-interval '2 minutes') into inside;
 return json_build_object(
  'count',(select count(*) from presence where at>now()-interval '2 minutes'),
  'people',coalesce((select json_agg(x) from (
    select round(s.lat::numeric,4) lat,round(s.lng::numeric,4) lng,
     case when p.public or (exists(select 1 from friends where a=auth.uid() and b=p.id) and exists(select 1 from friends where a=p.id and b=auth.uid())) then p.name end as name
    from presence s join profiles p using(id)
    where inside and s.id<>auth.uid() and s.at>now()-interval '2 minutes' order by random()) x),'[]'::json)); end $$;
revoke execute on all functions in schema public from public, anon;
grant execute on function me(),set_prefs(boolean,boolean),add_friend(text),leave(),ping(float8,float8),campus() to authenticated;
