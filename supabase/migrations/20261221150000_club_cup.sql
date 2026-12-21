create or replace function public.bozo_cup() returns jsonb language plpgsql security definer set search_path='' as $$
declare u text:=auth.uid()::text; today timestamptz:=date_trunc('day',now(),'America/Campo_Grande'); weekstart timestamptz:=date_trunc('week',now(),'America/Campo_Grande');
begin
if u is null or not bozo_private.take_rpc_budget('general') then raise exception 'Aguarde e tente novamente'; end if;
return jsonb_build_object(
'daily',(select jsonb_build_array(count(*),count(*) filter(where won),coalesce(max(points),0)) from bozo_private.results where user_id=u and played_at>=today and not abandoned),
'cup',(with games as (select r.user_id,p.name,r.points,row_number() over(partition by r.user_id order by r.points desc,r.id) n from bozo_private.results r join bozo_private.profiles p using(user_id) where p.visible and r.played_at>=weekstart and not r.abandoned), top as (select name,sum(points) pts,count(*) games,user_id=u mine from games where n<=3 group by user_id,name order by pts desc,name limit 20) select coalesce(jsonb_agg(top order by pts desc),'[]') from top),
'rivals',(with rivals as (select p.name,count(*) games,count(*) filter(where a.won) wins,count(*) filter(where b.won) theirs,max(a.points) best,max(b.points) other_best from bozo_private.results a join bozo_private.results b on a.room=b.room and a.version=b.version and abs(extract(epoch from a.played_at-b.played_at))<5 join bozo_private.profiles p on p.user_id=b.user_id where a.user_id=u and b.user_id<>u and exists(select 1 from bozo_private.friends f where f.accepted and ((f.requester=u and f.recipient=b.user_id) or (f.recipient=u and f.requester=b.user_id))) group by p.user_id,p.name order by games desc limit 30) select coalesce(jsonb_agg(rivals),'[]') from rivals));
end $$;
revoke all on function public.bozo_cup() from public,anon;
grant execute on function public.bozo_cup() to authenticated;
alter table public.rooms add column if not exists ambience text not null default 'club', add column if not exists voice_key uuid not null default gen_random_uuid();
create or replace function public.bozo_ambience(p_room text,p_scene text) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null or not bozo_private.take_rpc_budget('visual') or p_scene not in ('club','bar','gold','farm','city') then return false; end if;
update public.rooms set ambience=p_scene,revision=revision+1 where code=p_room and host_id::text=auth.uid()::text and game_state is null;
return found;
end $$;
revoke all on function public.bozo_ambience(text,text) from public,anon;
grant execute on function public.bozo_ambience(text,text) to authenticated;
