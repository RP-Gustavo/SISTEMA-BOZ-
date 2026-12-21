-- Bozo 3D: private request budgets, stricter room membership, safer invitation identifiers.
-- Existing rooms, scores, wallets and guest sessions remain intact.
BEGIN;
CREATE TABLE IF NOT EXISTS bozo_private.rpc_budget (
 user_id uuid NOT NULL,
 category text NOT NULL CHECK (category IN ('general','action','watch','visual')),
 window_start timestamptz NOT NULL,
 attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 120),
 PRIMARY KEY (user_id,category)
);
ALTER TABLE bozo_private.rpc_budget ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON bozo_private.rpc_budget FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION bozo_private.take_rpc_budget(p_category text)
RETURNS boolean LANGUAGE plpgsql SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); t timestamptz:=clock_timestamp(); n integer;
 cap integer:=CASE p_category WHEN 'action' THEN 120 WHEN 'watch' THEN 45 WHEN 'visual' THEN 60 WHEN 'general' THEN 60 ELSE 0 END;
BEGIN
 IF u IS NULL OR cap=0 THEN RETURN false; END IF;
 INSERT INTO bozo_private.rpc_budget AS b(user_id,category,window_start,attempts)
 VALUES(u,p_category,t,1)
 ON CONFLICT(user_id,category) DO UPDATE SET
 window_start=CASE WHEN b.window_start<=t-interval '1 minute' THEN t ELSE b.window_start END,
 attempts=CASE WHEN b.window_start<=t-interval '1 minute' THEN 1 ELSE b.attempts+1 END
 WHERE b.window_start<=t-interval '1 minute' OR b.attempts<cap
 RETURNING attempts INTO n;
 RETURN n IS NOT NULL;
END $$;
REVOKE ALL ON FUNCTION bozo_private.take_rpc_budget(text) FROM PUBLIC,anon,authenticated;
-- RLS continues to allow participants to receive the final room update.
ALTER POLICY read_own_room ON public.rooms
 USING (created_at>now()-interval '12 hours' AND
 (host_id=(select auth.uid())::text OR players @> jsonb_build_array(jsonb_build_object('id',(select auth.uid())::text))));


CREATE OR REPLACE FUNCTION public.bozo_action(p_code text, p_action text, p_version bigint, p_arg text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; r public.rooms%ROWTYPE; person text; paid text[]; result jsonb;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_rpc_budget('action') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF p_code IS NULL OR octet_length(p_code)>32 OR upper(trim(p_code)) !~ '^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$' OR p_action IS NULL OR p_action NOT IN ('start','leave','chat','set_below','roll','roll_below','hold','score') OR octet_length(coalesce(p_arg,''))>640 THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 IF p_action='chat' AND (p_arg IS NULL OR char_length(p_arg)>160) THEN RAISE EXCEPTION 'Mensagem inválida'; END IF;

  SELECT * INTO r FROM public.rooms WHERE code=upper(trim(p_code)) AND players @> jsonb_build_array(jsonb_build_object('id',u)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sala indisponível'; END IF;
  IF p_action='start' AND r.chip_stake>0 THEN
    IF r.host_id<>u OR r.status<>'waiting' OR jsonb_array_length(r.players)<2 OR r.chip_pot<>0 THEN RAISE EXCEPTION 'Não é possível iniciar esta sala'; END IF;
    SELECT array_agg(DISTINCT (x->>'id') ORDER BY (x->>'id')) INTO paid FROM jsonb_array_elements(r.players) x;
    IF cardinality(paid)<>jsonb_array_length(r.players) THEN RAISE EXCEPTION 'Participantes inválidos'; END IF;
    FOREACH person IN ARRAY paid LOOP
      UPDATE public.bozo_wallets SET balance=balance-r.chip_stake WHERE user_id=person AND balance>=r.chip_stake;
      IF NOT FOUND THEN RAISE EXCEPTION 'Um jogador não tem fichas suficientes'; END IF;
    END LOOP;
    UPDATE public.rooms SET chip_paid=paid,chip_pot=r.chip_stake*cardinality(paid) WHERE code=r.code;
  END IF;
  -- Em partida paga, o anfitrião não pode cancelar o pote para evitar perder.
  -- Transfere o controle a um participante ativo e registra a desistência normal.
  IF p_action='leave' AND r.chip_pot>0 AND NOT r.chip_settled AND r.status='playing' AND r.host_id=u THEN
    SELECT x->>'id' INTO person FROM jsonb_array_elements(r.game_state->'players') WITH ORDINALITY AS a(x,ord)
      WHERE x->>'id'<>u AND coalesce(x->>'left','0')<>'1' ORDER BY ord LIMIT 1;
    IF person IS NOT NULL THEN
      UPDATE public.rooms SET host_id=person WHERE code=r.code;
    END IF;
  END IF;
  result:=public.bozo_action_core(p_code,p_action,p_version,p_arg);
  SELECT * INTO r FROM public.rooms WHERE code=r.code;
  IF r.chip_pot>0 AND NOT r.chip_settled AND r.status IN ('finished','closed') THEN
    PERFORM public.bozo_chip_settle(r.code,r.status='closed');
    SELECT * INTO r FROM public.rooms WHERE code=r.code;
  END IF;
  RETURN to_jsonb(r);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_create_core(p_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text := auth.uid()::text; r public.rooms%ROWTYPE;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text; i integer; attempt integer; entropy bytea;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(u,0));
  -- Limita salas ativas do mesmo usuário e permite recuperar a sala de espera.
  SELECT * INTO r FROM public.rooms WHERE host_id=u AND status='waiting'
    AND created_at>now()-interval '12 hours' ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN RETURN to_jsonb(r); END IF;
  IF (SELECT count(*) FROM public.rooms WHERE host_id=u AND created_at>now()-interval '1 hour') >= 20
    THEN RAISE EXCEPTION 'Limite de salas por hora atingido'; END IF;
  IF (SELECT count(*) FROM public.rooms WHERE host_id=u AND status IN ('waiting','playing') AND created_at>now()-interval '12 hours') >= 4
    THEN RAISE EXCEPTION 'Limite de quatro salas ativas por anfitrião'; END IF;
  FOR attempt IN 1..30 LOOP
    c := ''; entropy:=extensions.gen_random_bytes(8);
    FOR i IN 1..8 LOOP
      c := c || substr(alphabet,1+get_byte(entropy,i-1)%length(alphabet),1);
    END LOOP;
    IF c !~ '[0-9]' OR c !~ '[A-Z]' THEN CONTINUE; END IF;
    INSERT INTO public.rooms(code,host_id,players,status)
      VALUES(c,u,jsonb_build_array(jsonb_build_object('id',u,'name',left(coalesce(nullif(trim(regexp_replace(p_name,'[[:cntrl:]]','','g')),''),'Jogador'),12))),'waiting')
      ON CONFLICT(code) DO NOTHING RETURNING * INTO r;
    IF FOUND THEN RETURN to_jsonb(r); END IF;
  END LOOP;
  RAISE EXCEPTION 'Não foi possível gerar código. Tente novamente.';
END $function$
;

CREATE OR REPLACE FUNCTION public.bozo_create(p_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE result jsonb;
BEGIN

 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF octet_length(coalesce(p_name,''))>192 THEN RAISE EXCEPTION 'Nome inválido'; END IF;
  result:=public.bozo_create_core(p_name);
  IF (result->>'chip_stake')::integer>0 THEN RAISE EXCEPTION 'Atualize o jogo para acessar salas com fichas'; END IF;
  RETURN result;
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_create_chips(p_name text, p_stake integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; r public.rooms%ROWTYPE; w jsonb; c text;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF octet_length(coalesce(p_name,''))>192 THEN RAISE EXCEPTION 'Nome inválido'; END IF;

  IF p_stake IS NULL OR p_stake NOT BETWEEN 0 AND 100000 THEN RAISE EXCEPTION 'Entrada inválida'; END IF;
  w:=public.bozo_wallet_row(u);
  IF (w->>'balance')::bigint<p_stake THEN RAISE EXCEPTION 'Saldo insuficiente. Reivindique suas fichas.'; END IF;
  c:=public.bozo_create_core(p_name)->>'code';
  SELECT * INTO r FROM public.rooms WHERE code=c FOR UPDATE;
  IF r.host_id<>u OR r.status<>'waiting' THEN RAISE EXCEPTION 'Sala não disponível'; END IF;
  IF r.chip_stake<>p_stake AND jsonb_array_length(r.players)>1 THEN RAISE EXCEPTION 'Já existem convidados: mantenha a entrada anterior ou encerre a sala'; END IF;
  UPDATE public.rooms SET chip_stake=p_stake,revision=revision+1,updated_at=now() WHERE code=c RETURNING * INTO r;
  RETURN to_jsonb(r);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_rematch(p_code text, p_version bigint, p_choice text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; r public.rooms%ROWTYPE; roster jsonb; ps jsonb; g jsonb; eligible text[]; ready text[]; person text; host text; paid text[];
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_rpc_budget('action') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF p_code IS NULL OR octet_length(p_code)>32 OR upper(trim(p_code)) !~ '^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$' THEN RAISE EXCEPTION 'Código inválido'; END IF;

 IF p_choice IS NULL OR p_choice NOT IN ('again','leave') THEN RAISE EXCEPTION 'Opção inválida'; END IF;
 SELECT * INTO r FROM public.rooms WHERE code=upper(trim(p_code)) AND players @> jsonb_build_array(jsonb_build_object('id',u)) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Você não participa desta sala'; END IF;
 IF r.status<>'finished' OR r.game_version IS DISTINCT FROM p_version THEN RAISE EXCEPTION 'A partida foi alterada. Aguarde a atualização.'; END IF;
 IF r.chip_pot>0 AND NOT r.chip_settled THEN RAISE EXCEPTION 'Aguarde a distribuição do pote.'; END IF;
 SELECT coalesce(jsonb_agg(p ORDER BY ord),'[]'::jsonb),coalesce(array_agg(p->>'id' ORDER BY ord),ARRAY[]::text[]) INTO roster,eligible
 FROM jsonb_array_elements(r.players) WITH ORDINALITY a(p,ord)
 WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(r.game_state->'players') q WHERE q->>'id'=p->>'id' AND coalesce(q->>'left','0')<>'1')
 AND (p_choice<>'leave' OR p->>'id'<>u);
 SELECT coalesce(array_agg(DISTINCT x),ARRAY[]::text[]) INTO ready FROM unnest(r.rematch_ready) x WHERE x=ANY(eligible);
 host:=CASE WHEN r.host_id=ANY(eligible) THEN r.host_id ELSE eligible[1] END;
 IF p_choice='leave' THEN
  UPDATE public.rooms SET players=roster,host_id=coalesce(host,r.host_id),rematch_ready=ready,status=CASE WHEN cardinality(eligible)=0 THEN 'closed' ELSE 'finished' END,revision=revision+1,updated_at=now()
  WHERE code=r.code RETURNING * INTO r;
  RETURN to_jsonb(r);
 END IF;
 IF r.created_at<now()-interval '12 hours' THEN RAISE EXCEPTION 'Sala expirada. Crie uma nova.'; END IF;
 IF NOT (u=ANY(eligible)) OR cardinality(eligible)<2 THEN RAISE EXCEPTION 'São necessários pelo menos dois jogadores para a revanche.'; END IF;
 IF r.chip_stake>0 AND NOT EXISTS (SELECT 1 FROM public.bozo_wallets WHERE user_id=u AND balance>=r.chip_stake) THEN RAISE EXCEPTION 'Saldo insuficiente para a revanche. Volte ao menu para reivindicar fichas.'; END IF;
 IF NOT (u=ANY(ready)) THEN ready:=array_append(ready,u); END IF;
 IF cardinality(ready)<cardinality(eligible) THEN
  UPDATE public.rooms SET rematch_ready=ready,revision=revision+1,updated_at=now() WHERE code=r.code RETURNING * INTO r;
  RETURN to_jsonb(r);
 END IF;
 paid:=ARRAY[]::text[];
 IF r.chip_stake>0 THEN
  SELECT array_agg(x ORDER BY x) INTO paid FROM unnest(eligible) x;
  FOREACH person IN ARRAY paid LOOP
   UPDATE public.bozo_wallets SET balance=balance-r.chip_stake WHERE user_id=person AND balance>=r.chip_stake;
   IF NOT FOUND THEN RAISE EXCEPTION 'Um jogador não tem fichas suficientes para a revanche.'; END IF;
  END LOOP;
 END IF;
 SELECT jsonb_agg(p||'{"S":{},"B":{}}'::jsonb ORDER BY ord) INTO ps FROM jsonb_array_elements(roster) WITH ORDINALITY a(p,ord);
 g:=jsonb_build_object('host',host,'started',true,'players',ps,'turn',0,'d','[0,0,0,0,0]'::jsonb,'held','[0,0,0,0,0]'::jsonb,'rolls',0,'seq',0,'rl','[]'::jsonb,'over',false,'win','[]'::jsonb,'mode','online','rm',r.code,'last_below',false,'raw_d','[]'::jsonb,'top_d','[0,0,0,0,0]'::jsonb,'below_armed',false);
 UPDATE public.rooms SET host_id=host,players=roster,game_state=g,status='playing',chip_paid=paid,chip_pot=r.chip_stake*cardinality(paid),chip_settled=false,chip_payouts='{}'::jsonb,rematch_ready=ARRAY[]::text[],created_at=now(),updated_at=now(),revision=revision+1,game_version=game_version+1 WHERE code=r.code RETURNING * INTO r;
 RETURN to_jsonb(r);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_room_visibility(p_code text, p_public boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE r public.rooms%ROWTYPE; u text:=auth.uid()::text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sem sessão'; END IF;
 IF NOT bozo_private.take_rpc_budget('action') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF p_code IS NULL OR octet_length(p_code)>32 OR upper(trim(p_code)) !~ '^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$' THEN RAISE EXCEPTION 'Código inválido'; END IF;

 UPDATE public.rooms SET is_public=coalesce(p_public,false),revision=revision+1,updated_at=now() WHERE code=upper(trim(p_code)) AND host_id=u AND status='waiting' AND created_at>now()-interval '12 hours' RETURNING * INTO r;
 IF NOT FOUND THEN RAISE EXCEPTION 'Somente o anfitrião pode alterar a sala antes do início'; END IF;
 RETURN to_jsonb(r);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_watch(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE r public.rooms%ROWTYPE; g jsonb; ps jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sem sessão'; END IF;
 IF NOT bozo_private.take_rpc_budget('watch') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF p_code IS NULL OR octet_length(p_code)>32 OR upper(trim(p_code)) !~ '^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$' THEN RAISE EXCEPTION 'Partida pública indisponível'; END IF;

 SELECT * INTO r FROM public.rooms WHERE code=upper(trim(p_code)) AND is_public AND status IN ('playing','finished') AND created_at>now()-interval '12 hours';
 IF NOT FOUND THEN RAISE EXCEPTION 'Partida pública indisponível'; END IF;
 g:=r.game_state;
 SELECT jsonb_agg(jsonb_build_object('id','spectator-'||ord,'name',p->>'name','S',p->'S','B',p->'B','left',coalesce(p->'left','0'::jsonb)) ORDER BY ord) INTO ps FROM jsonb_array_elements(g->'players') WITH ORDINALITY a(p,ord);
 RETURN jsonb_build_object('version',r.game_version,'state',(g-'host'-'players')||jsonb_build_object('players',ps,'mode','spectator'));
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_wallet()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; c text;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 

  FOR c IN SELECT code FROM public.rooms WHERE u=ANY(chip_paid) AND NOT chip_settled AND chip_pot>0
    AND created_at<now()-interval '12 hours' ORDER BY code FOR UPDATE SKIP LOCKED
  LOOP
    PERFORM public.bozo_chip_settle(c,true);
    UPDATE public.rooms SET status='closed',revision=revision+1 WHERE code=c;
  END LOOP;
  RETURN public.bozo_wallet_row(u);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_claim_chips()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 

  PERFORM public.bozo_wallet_row(u);
  UPDATE public.bozo_wallets SET balance=balance+5000,last_claim=now()
    WHERE user_id=u AND (last_claim IS NULL OR last_claim<=now()-interval '24 hours');
  IF NOT FOUND THEN RAISE EXCEPTION 'Bônus já reivindicado. Aguarde 24 horas.'; END IF;
  RETURN public.bozo_wallet_row(u);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_recent_matches()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; data jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sem sessão'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 

 SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.played_at DESC),'[]'::jsonb) INTO data FROM (SELECT played_at,points,won,abandoned,general_boca,xp FROM bozo_private.results WHERE user_id=u ORDER BY played_at DESC,id DESC LIMIT 20) r;
 RETURN data;
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_profile(p_name text DEFAULT NULL::text, p_avatar text DEFAULT NULL::text, p_visible boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; p bozo_private.profiles%ROWTYPE; stats jsonb; streak int;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sem sessão'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF octet_length(coalesce(p_name,''))>192 THEN RAISE EXCEPTION 'Nome inválido'; END IF;
 IF octet_length(coalesce(p_avatar,''))>32 THEN RAISE EXCEPTION 'Avatar inválido'; END IF;

 IF p_avatar IS NOT NULL AND p_avatar NOT IN ('♟','🎲','🦊','🦁','🐺','🏆','⚡','🎯') THEN RAISE EXCEPTION 'Avatar inválido'; END IF;
 INSERT INTO bozo_private.profiles(user_id) VALUES(u) ON CONFLICT DO NOTHING;
 UPDATE bozo_private.profiles SET name=coalesce(nullif(trim(left(regexp_replace(p_name,'[[:cntrl:]]','','g'),12)),''),name),avatar=coalesce(p_avatar,avatar),visible=coalesce(p_visible,visible),
 last_seen=now() WHERE user_id=u RETURNING * INTO p;
 SELECT jsonb_build_object('matches',count(*),'wins',count(*) FILTER (WHERE won),'best',coalesce(max(points),0),'general',count(*) FILTER (WHERE general_boca),'xp',coalesce(sum(xp),0)) INTO stats FROM bozo_private.results WHERE user_id=u;
 SELECT count(*) INTO streak FROM bozo_private.results r WHERE user_id=u AND won AND r.id>coalesce((SELECT max(id) FROM bozo_private.results WHERE user_id=u AND NOT won),0);
 RETURN (to_jsonb(p)-'user_id'-'last_seen')||stats||jsonb_build_object('streak',streak);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_club(p_period text DEFAULT 'all'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; since timestamptz; ranking jsonb; room_list jsonb; online_list jsonb; friends_list jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sem sessão'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF p_period IS NULL OR p_period NOT IN ('all','week','month') THEN RAISE EXCEPTION 'Período inválido'; END IF;

 since:=CASE p_period WHEN 'week' THEN date_trunc('week',now()) WHEN 'month' THEN date_trunc('month',now()) ELSE '-infinity'::timestamptz END;
 UPDATE bozo_private.profiles SET last_seen=now() WHERE user_id=u;
 SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.xp DESC,q.wins DESC,q.name),'[]'::jsonb) INTO ranking FROM (
  SELECT p.name,p.avatar,sum(r.xp) xp,count(*) FILTER(WHERE r.won) wins,count(*) matches
  FROM bozo_private.profiles p JOIN bozo_private.results r USING(user_id)
  WHERE p.visible AND r.played_at>=since GROUP BY p.user_id,p.name,p.avatar ORDER BY sum(r.xp) DESC,count(*) FILTER(WHERE r.won) DESC,p.user_id LIMIT 30) q;
 SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO room_list FROM (
 SELECT r.code,r.status,r.chip_stake stake,jsonb_array_length(r.players) players,r.players->0->>'name' host FROM public.rooms r
 WHERE r.is_public AND r.status IN ('waiting','playing') AND r.created_at>now()-interval '12 hours' ORDER BY r.updated_at DESC LIMIT 30) q;
 SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO online_list FROM (
 SELECT name,avatar,friend_code FROM bozo_private.profiles WHERE visible AND last_seen>now()-interval '3 minutes' AND user_id<>u ORDER BY last_seen DESC LIMIT 30) q;
 SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO friends_list FROM (
 SELECT p.name,p.avatar,p.friend_code,f.accepted,(f.recipient=u) incoming,(p.last_seen>now()-interval '3 minutes') online
 FROM bozo_private.friends f JOIN bozo_private.profiles p ON p.user_id=CASE WHEN f.requester=u THEN f.recipient ELSE f.requester END
 WHERE f.requester=u OR f.recipient=u ORDER BY f.accepted DESC,p.name LIMIT 100) q;
 RETURN jsonb_build_object('ranking',ranking,'rooms',room_list,'online',online_list,'friends',friends_list);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_cosmetic(p_item text, p_buy boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; p bozo_private.profiles%ROWTYPE; price integer; kind text; result jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sem sessão'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF p_item IS NULL OR octet_length(p_item)>24 OR p_buy IS NULL THEN RAISE EXCEPTION 'Item inválido'; END IF;

 SELECT k,c INTO kind,price FROM (VALUES ('classic','theme',0),('burgundy','theme',350),('navy','theme',350),('rustic','theme',350),('ivory','dice',0),('obsidian','dice',300),('amber','dice',300),('leather','cup',0),('walnut','cup',250),('midnight','cup',250)) x(i,k,c) WHERE i=p_item;
 IF kind IS NULL THEN RAISE EXCEPTION 'Item inválido'; END IF;
 INSERT INTO bozo_private.profiles(user_id) VALUES(u) ON CONFLICT DO NOTHING;
 SELECT * INTO p FROM bozo_private.profiles WHERE user_id=u FOR UPDATE;
 IF NOT p_item=ANY(p.owned) THEN
  IF NOT p_buy THEN RAISE EXCEPTION 'Item ainda não desbloqueado'; END IF;
  UPDATE public.bozo_wallets SET balance=balance-price WHERE user_id=u AND balance>=price;
  IF NOT FOUND THEN RAISE EXCEPTION 'Saldo insuficiente'; END IF;
  p.owned:=array_append(p.owned,p_item);
 END IF;
 UPDATE bozo_private.profiles SET owned=p.owned,selected_theme=CASE WHEN kind='theme' THEN p_item ELSE selected_theme END,selected_dice=CASE WHEN kind='dice' THEN p_item ELSE selected_dice END,selected_cup=CASE WHEN kind='cup' THEN p_item ELSE selected_cup END WHERE user_id=u;
 result:=public.bozo_profile();
 IF result ? 'error' THEN RAISE EXCEPTION '%', result->>'error'; END IF;
 RETURN result;
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_friend(p_code uuid, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; v text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sem sessão'; END IF;
 IF NOT bozo_private.take_rpc_budget('general') THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 BEGIN
 IF p_code IS NULL OR p_action IS NULL OR p_action NOT IN ('request','accept','remove') THEN RAISE EXCEPTION 'Ação inválida'; END IF;

 SELECT user_id INTO v FROM bozo_private.profiles WHERE friend_code=p_code;
 IF v IS NULL OR v=u THEN RAISE EXCEPTION 'Código de amigo inválido'; END IF;
 IF p_action='request' THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(least(u,v),1));
  PERFORM pg_advisory_xact_lock(hashtextextended(greatest(u,v),1));
  IF (SELECT count(*) FROM bozo_private.friends WHERE requester=v OR recipient=v)>=100 THEN RAISE EXCEPTION 'Limite de amigos atingido'; END IF;
  IF (SELECT count(*) FROM bozo_private.friends WHERE requester=u OR recipient=u)>=100 THEN RAISE EXCEPTION 'Limite de amigos atingido'; END IF;
  INSERT INTO bozo_private.friends(requester,recipient) VALUES(u,v) ON CONFLICT DO NOTHING;
 ELSIF p_action='accept' THEN UPDATE bozo_private.friends SET accepted=true WHERE requester=v AND recipient=u;
 ELSIF p_action='remove' THEN DELETE FROM bozo_private.friends WHERE (requester=u AND recipient=v) OR (requester=v AND recipient=u);
 ELSE RAISE EXCEPTION 'Ação inválida'; END IF;
 RETURN jsonb_build_object('ok',true);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_join_chips(p_code text, p_name text, p_stake integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; r public.rooms%ROWTYPE; w jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_room_lookup() THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 IF p_code IS NULL OR octet_length(p_code)>32 OR upper(trim(p_code)) !~ '^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$' THEN RETURN jsonb_build_object('error','Código inválido'); END IF;
 IF octet_length(coalesce(p_name,''))>192 THEN RETURN jsonb_build_object('error','Nome inválido'); END IF;
 BEGIN
   SELECT * INTO r FROM public.rooms WHERE code=upper(trim(p_code)) FOR UPDATE;
   IF NOT FOUND OR r.status='closed' OR r.created_at<now()-interval '12 hours' THEN RETURN jsonb_build_object('error','Sala não encontrada ou expirada'); END IF;
   IF p_stake IS DISTINCT FROM r.chip_stake THEN RETURN jsonb_build_object('error','Entrada alterada. Consulte a sala novamente.'); END IF;
   IF r.status='waiting' AND r.chip_stake>0 THEN
     w:=public.bozo_wallet_row(u);
     IF (w->>'balance')::bigint<r.chip_stake THEN RETURN jsonb_build_object('error','Saldo insuficiente. Reivindique suas fichas.'); END IF;
   END IF;
   RETURN public.bozo_join_core(p_code,p_name);
 EXCEPTION WHEN raise_exception THEN
   RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$
;

CREATE OR REPLACE FUNCTION public.bozo_room_price(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE r public.rooms%ROWTYPE; u text:=auth.uid()::text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
 IF NOT bozo_private.take_room_lookup() THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
 IF p_code IS NULL OR octet_length(p_code)>32 OR upper(trim(p_code)) !~ '^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$' THEN RETURN jsonb_build_object('error','Código inválido'); END IF;
 SELECT * INTO r FROM public.rooms WHERE code=upper(trim(p_code));
 IF NOT FOUND OR r.status='closed' OR r.created_at<now()-interval '12 hours' THEN RETURN jsonb_build_object('error','Sala não encontrada ou expirada'); END IF;
 RETURN jsonb_build_object('stake',r.chip_stake,'status',r.status,'member',r.players @> jsonb_build_array(jsonb_build_object('id',u)));
END $function$
;

CREATE OR REPLACE FUNCTION public.bozo_seat_visual(p_room text, p_style text, p_gesture text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u text:=auth.uid()::text; stamp bigint:=floor(extract(epoch from clock_timestamp())*1000);
begin
 if u is null or p_style is null or p_style !~ '^[0-4]{7}$' or p_gesture is null or p_gesture not in ('','cigar','cigarette','whisky') then return false; end if;
 if p_room is null or octet_length(p_room)>32 or p_room !~ '^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$' then return false; end if;
 if not bozo_private.take_rpc_budget('visual') then return false; end if;
 update public.rooms r set seat_visuals=jsonb_set(
 (select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) from jsonb_each(r.seat_visuals) where r.players @> jsonb_build_array(jsonb_build_object('id',key))),array[u], jsonb_build_object('look',p_style,'act',p_gesture,'at',stamp)),revision=revision+1
 where code=p_room and created_at>now()-interval '12 hours' and status<>'closed' and players @> jsonb_build_array(jsonb_build_object('id',u))
 and coalesce((seat_visuals->u->>'at')::bigint,0)<stamp-CASE WHEN p_gesture='' THEN 700 ELSE 2200 END
 and (p_gesture<>'' or seat_visuals->u->>'look' is distinct from p_style);
 return found;
end $function$
;

CREATE OR REPLACE FUNCTION public.bozo_join_core(p_code text, p_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE r public.rooms%ROWTYPE; uid text := auth.uid()::text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
  SELECT * INTO r FROM public.rooms WHERE code=upper(trim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sala não encontrada'; END IF;
  IF r.status='closed' OR r.created_at<now()-interval '12 hours' THEN RAISE EXCEPTION 'Sala encerrada ou expirada'; END IF;
  IF r.players @> jsonb_build_array(jsonb_build_object('id',uid)) THEN RETURN to_jsonb(r); END IF;
  IF r.status<>'waiting' THEN RAISE EXCEPTION 'Partida já iniciada'; END IF;
  IF jsonb_array_length(r.players)>=4 THEN RAISE EXCEPTION 'Sala cheia (máximo de 4 jogadores)'; END IF;
  UPDATE public.rooms SET players=players||jsonb_build_array(jsonb_build_object('id',uid,'name',left(coalesce(nullif(trim(regexp_replace(p_name,'[[:cntrl:]]','','g')),''),'Jogador'),12))),
    revision=revision+1, updated_at=now() WHERE code=r.code RETURNING * INTO r;
  RETURN to_jsonb(r);
END $function$
;

-- Tighten default privileges for future functions owned by the migrating role.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA bozo_private REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
-- Rerun policy and privilege checks automatically as part of the migration.
DO $$
BEGIN
 IF has_table_privilege('anon','public.rooms','SELECT,INSERT,UPDATE,DELETE')
 OR has_table_privilege('authenticated','public.rooms','INSERT,UPDATE,DELETE')
 OR has_table_privilege('authenticated','public.bozo_wallets','SELECT,INSERT,UPDATE,DELETE')
 OR has_function_privilege('anon','public.bozo_action(text,text,bigint,text)','EXECUTE')
 OR has_function_privilege('authenticated','public.bozo_action_core(text,text,bigint,text)','EXECUTE')
 OR has_function_privilege('authenticated','bozo_private.take_rpc_budget(text)','EXECUTE')
 THEN RAISE EXCEPTION 'Unexpected public privileges'; END IF;
END $$;
-- Run in an isolated transaction as database owner. The synthetic game is rolled back.
DO $$
DECLARE a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
 row_data jsonb; v bigint; room_code text; second_code text; i int; n int; ended boolean;
BEGIN
 BEGIN
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  row_data:=public.bozo_claim_chips();
  IF row_data->>'balance'<>'5000' OR NOT (public.bozo_claim_chips() ? 'error') THEN RAISE EXCEPTION 'Claim limit failed'; END IF;
  row_data:=public.bozo_create_chips('Security test A',300); room_code:=row_data->>'code';
  IF room_code IS NULL OR room_code !~ '^[A-Z2-9]{8}$' THEN RAISE EXCEPTION 'Invitation creation failed'; END IF;
  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  IF public.bozo_claim_chips()->>'balance'<>'5000' THEN RAISE EXCEPTION 'Second wallet failed'; END IF;
  IF NOT (public.bozo_action(room_code,'start',0,NULL) ? 'error') THEN RAISE EXCEPTION 'Outsider started room'; END IF;
  IF NOT (public.bozo_join_chips(room_code,'Security test B',0) ? 'error') THEN RAISE EXCEPTION 'Stake bypass'; END IF;
  row_data:=public.bozo_join_chips(room_code,'Security test B',300);
  IF jsonb_array_length(row_data->'players')<>2 THEN RAISE EXCEPTION 'Join failed: %',row_data->>'error'; END IF;
  IF NOT (public.bozo_room_visibility(room_code,true) ? 'error') THEN RAISE EXCEPTION 'Non-host changed visibility'; END IF;
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  row_data:=public.bozo_action(room_code,'start',0,NULL); v:=(row_data->>'game_version')::bigint;
  IF row_data->>'status'<>'playing' OR row_data->>'chip_pot'<>'600' OR public.bozo_wallet()->>'balance'<>'4700' THEN RAISE EXCEPTION 'Paid start failed: %',row_data->>'error'; END IF;
  IF NOT (public.bozo_action(room_code,'roll',v-1,NULL) ? 'error') THEN RAISE EXCEPTION 'Replay accepted'; END IF;
  IF NOT (public.bozo_action(room_code,'score',v,'999') ? 'error') THEN RAISE EXCEPTION 'Invalid score accepted'; END IF;
  IF NOT (public.bozo_action(room_code,'chat',v,repeat('a',161)) ? 'error') THEN RAISE EXCEPTION 'Invalid chat accepted'; END IF;
  row_data:=public.bozo_action(room_code,'roll_below',v,NULL);
  IF row_data ? 'error' OR (row_data->'game_state'->>'rolls')::integer<>1 THEN RAISE EXCEPTION 'Valid roll failed: %',row_data->>'error'; END IF;
  FOR i IN 0..4 LOOP
   IF (row_data->'game_state'->'d'->>i)::integer+(row_data->'game_state'->'top_d'->>i)::integer<>7 THEN RAISE EXCEPTION 'Invert rule failed'; END IF;
  END LOOP;
  v:=(row_data->>'game_version')::bigint; ended:=row_data->>'status'='finished';
  PERFORM set_config('request.jwt.claim.sub',c::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO n FROM public.rooms WHERE code=room_code;
  IF n<>0 THEN RAISE EXCEPTION 'Private room leaked by RLS'; END IF;
  EXECUTE 'RESET ROLE';
  IF NOT (public.bozo_watch(room_code) ? 'error') THEN RAISE EXCEPTION 'Private room leaked to spectator'; END IF;
  IF public.bozo_seat_visual(room_code,'0000000','') THEN RAISE EXCEPTION 'Outsider modified avatar'; END IF;
  FOR i IN 1..45 LOOP PERFORM public.bozo_watch('INVALID'); END LOOP;
  IF public.bozo_watch(room_code)->>'error'<>'Muitas tentativas. Aguarde um minuto.' THEN RAISE EXCEPTION 'Watch quota failed'; END IF;
  FOR i IN 1..30 LOOP PERFORM public.bozo_room_price('INVALID'); END LOOP;
  IF public.bozo_room_price(room_code)->>'error'<>'Muitas tentativas. Aguarde um minuto.' THEN RAISE EXCEPTION 'Lookup quota failed'; END IF;
  FOR i IN 1..120 LOOP PERFORM public.bozo_action(room_code,'invalid',0,NULL); END LOOP;
  IF public.bozo_action(room_code,'roll',0,NULL)->>'error'<>'Muitas tentativas. Aguarde um minuto.' THEN RAISE EXCEPTION 'Action quota failed'; END IF;
  row_data:=public.bozo_create_chips('Security test C',0); second_code:=row_data->>'code';
  IF second_code IS NULL OR second_code=room_code THEN RAISE EXCEPTION 'Independent room failed'; END IF;
  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO n FROM public.rooms WHERE code=room_code;
  IF n<>1 THEN RAISE EXCEPTION 'Member RLS failed'; END IF;
  EXECUTE 'RESET ROLE';
  IF public.bozo_wallet()->>'balance'<>'4700' AND NOT ended THEN RAISE EXCEPTION 'Incorrect stake debit'; END IF;
  -- All synthetic updates, including quota rows, must be rolled back.
  RAISE EXCEPTION USING ERRCODE='BZ001', MESSAGE='Security checks successful; rollback test fixture';
 EXCEPTION WHEN SQLSTATE 'BZ001' THEN
  RAISE NOTICE 'Bozo security checks passed; test fixtures rolled back';
 END;
END $$;

COMMIT;
