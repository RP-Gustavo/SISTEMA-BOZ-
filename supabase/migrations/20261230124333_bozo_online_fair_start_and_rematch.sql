-- Uma única distribuição uniforme para as faces e a abertura da sala.
-- Cada chamada usa uma amostra nova, sem consultar o jogador, placar ou força.
CREATE FUNCTION bozo_private.draw_index(choices integer)
RETURNS integer LANGUAGE plpgsql VOLATILE STRICT SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  sample bytea;
  n integer;
  cutoff integer;
BEGIN
  IF choices NOT IN (2,3,4,6) THEN
    RAISE EXCEPTION 'Quantidade de opções inválida';
  END IF;
  -- Para 6, ficam 65.532 valores (10.922 por face). Para 3, ficam 65.535.
  cutoff := 65536 - (65536 % choices);
  LOOP
    sample := extensions.gen_random_bytes(2);
    n := get_byte(sample,0)*256 + get_byte(sample,1);
    IF n < cutoff THEN RETURN n % choices; END IF;
  END LOOP;
END
$function$;
REVOKE ALL ON FUNCTION bozo_private.draw_index(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION bozo_private.draw_index(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.bozo_die()
RETURNS integer LANGUAGE sql VOLATILE SECURITY INVOKER
SET search_path TO ''
RETURN 1 + bozo_private.draw_index(6);

-- A ordem anterior continua em game_state mesmo quando alguém sai da sala.
-- Procura o próximo ID nessa ordem e encontra o lugar dele na lista atual.
CREATE FUNCTION bozo_private.next_starter(previous_game jsonb, eligible text[])
RETURNS integer LANGUAGE plpgsql IMMUTABLE STRICT SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  players jsonb := previous_game->'players';
  n integer := jsonb_array_length(players);
  -- Antes desta versão, o assento zero sempre abria a partida.
  previous_starter integer := coalesce((previous_game->>'starter')::integer,0);
  candidate text;
  seat integer;
BEGIN
  FOR step IN 1..n LOOP
    candidate := players->((previous_starter + step) % n)->>'id';
    seat := array_position(eligible,candidate);
    IF seat IS NOT NULL THEN RETURN seat - 1; END IF;
  END LOOP;
  RAISE EXCEPTION 'Não foi possível definir quem começa a revanche';
END
$function$;
REVOKE ALL ON FUNCTION bozo_private.next_starter(jsonb,text[]) FROM PUBLIC, anon, authenticated;

-- A abertura é gravada no mesmo UPDATE protegido pelo bloqueio da sala.
CREATE OR REPLACE FUNCTION public.bozo_action_core(p_code text, p_action text, p_version bigint, p_arg text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  u text := auth.uid()::text; r public.rooms%ROWTYPE; g jsonb; ps jsonb;
  starter integer;
  pl jsonb; n integer; turn_i integer; i integer; j integer; idx integer;
  rolls integer; ds integer[]; held integer[]; top_ds integer[]; use_below boolean; rolled integer[] := ARRAY[]::integer[]; raw_ds integer[] := ARRAY[NULL::integer,NULL,NULL,NULL,NULL];
  counts integer[]; faces text; shape text; pts integer := 0; bonus boolean := false;
  k text := p_arg; first_roll boolean; finished boolean; wins jsonb := '[]'::jsonb;
  best_score integer := -1; player_score integer; name_text text;
  clear_turn boolean := false; active_count integer := 0; group_count integer; held_count integer;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Jogador não autenticado'; END IF;
  SELECT * INTO r FROM public.rooms WHERE code=upper(trim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sala não encontrada'; END IF;
  IF NOT (r.players @> jsonb_build_array(jsonb_build_object('id',u))) THEN RAISE EXCEPTION 'Você não participa desta sala'; END IF;
  IF r.status='closed' OR r.created_at<now()-interval '12 hours' THEN RAISE EXCEPTION 'Sala encerrada ou expirada'; END IF;
  IF p_action='chat' THEN
    IF nullif(trim(p_arg),'') IS NULL THEN RETURN to_jsonb(r); END IF;
    SELECT x->>'name' INTO name_text FROM jsonb_array_elements(r.players) x WHERE x->>'id'=u;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(r.chat) x WHERE x->>'id'=u AND (x->>'at')::timestamptz>clock_timestamp()-interval '1 second')
      THEN RAISE EXCEPTION 'Aguarde um segundo para enviar outra mensagem'; END IF;
    r.chat := r.chat||jsonb_build_array(jsonb_build_object('id',u,'n',name_text,'x',left(trim(p_arg),160),'at',clock_timestamp(),'key',gen_random_uuid()));
    IF jsonb_array_length(r.chat)>40 THEN r.chat := r.chat-0; END IF;
    UPDATE public.rooms SET chat=r.chat,revision=revision+1,updated_at=now() WHERE code=r.code RETURNING * INTO r;
    RETURN to_jsonb(r);
  END IF;
  -- O cliente pede a jogada. Assento inicial e faces são exclusivos do servidor.
  IF p_action IN ('start','roll','roll_below') AND p_arg IS NOT NULL THEN
    RAISE EXCEPTION 'O sorteio não aceita valores do jogador';
  END IF;
  IF p_action='start' THEN
    IF u<>r.host_id OR r.status<>'waiting' OR jsonb_array_length(r.players)<2 THEN RAISE EXCEPTION 'Somente o anfitrião pode iniciar com 2 a 4 jogadores'; END IF;
    SELECT jsonb_agg(x||'{"S":{},"B":{}}'::jsonb ORDER BY ord) INTO ps FROM jsonb_array_elements(r.players) WITH ORDINALITY AS a(x,ord);
    starter := bozo_private.draw_index(jsonb_array_length(ps));
    g := jsonb_build_object('host',u,'started',true,'players',ps,
      'starter',starter,'turn',starter,'rematch',false,'d','[0,0,0,0,0]'::jsonb,
      'held','[0,0,0,0,0]'::jsonb,'top_d','[0,0,0,0,0]'::jsonb,'below_armed',false,'rolls',0,'seq',0,'rl','[]'::jsonb,'over',false,'win','[]'::jsonb,'mode','online','rm',r.code);
    r.status := 'playing';
  ELSIF p_action='leave' THEN
    IF u=r.host_id THEN
      UPDATE public.rooms SET status='closed',revision=revision+1,updated_at=now() WHERE code=r.code RETURNING * INTO r;
      RETURN to_jsonb(r);
    END IF;
    IF r.status<>'playing' THEN
      SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb) INTO ps FROM jsonb_array_elements(r.players) WITH ORDINALITY a(x,ord) WHERE x->>'id'<>u;
      UPDATE public.rooms SET players=ps,revision=revision+1,updated_at=now() WHERE code=r.code RETURNING * INTO r;
      RETURN to_jsonb(r);
    END IF;
    g:=r.game_state; ps:=g->'players'; turn_i:=(g->>'turn')::integer;
    SELECT (ord-1)::integer INTO idx FROM jsonb_array_elements(ps) WITH ORDINALITY a(x,ord) WHERE x->>'id'=u;
    IF (ps->idx->>'left')='1' THEN RETURN to_jsonb(r); END IF;
    ps:=jsonb_set(ps,ARRAY[idx::text,'left'],'1'::jsonb);
    g:=jsonb_set(g,'{players}',ps);
    clear_turn:=idx=turn_i;
  ELSE
    IF r.status<>'playing' THEN RAISE EXCEPTION 'A partida não está em andamento'; END IF;
    IF p_version IS DISTINCT FROM r.game_version THEN RAISE EXCEPTION 'Partida atualizada. Tente novamente'; END IF;
    g:=r.game_state; ps:=g->'players'; turn_i:=(g->>'turn')::integer;
    IF (g->>'over')::boolean OR ps->turn_i->>'id'<>u OR coalesce(ps->turn_i->>'left','0')='1' THEN RAISE EXCEPTION 'Não é sua vez'; END IF;
    rolls:=(g->>'rolls')::integer;
    SELECT array_agg(value::integer ORDER BY ord) INTO ds FROM jsonb_array_elements_text(g->'d') WITH ORDINALITY a(value,ord);
    SELECT array_agg(value::integer ORDER BY ord) INTO held FROM jsonb_array_elements_text(g->'held') WITH ORDINALITY a(value,ord);
    IF p_action='set_below' THEN
      IF rolls>=3 OR 0<>ALL(held) OR p_arg IS NULL OR p_arg NOT IN ('on','off') THEN RAISE EXCEPTION 'Não é possível cantar em baixo agora'; END IF;
      g:=jsonb_set(g,'{below_armed}',to_jsonb(p_arg='on'));
    ELSIF p_action IN ('roll','roll_below') THEN
      IF rolls>=3 OR 0<>ALL(held) THEN RAISE EXCEPTION 'Não é possível rolar agora'; END IF;
      use_below:=p_action='roll_below' OR coalesce((g->>'below_armed')::boolean,false);
      SELECT array_agg(coalesce((g->'top_d'->>x)::integer, CASE WHEN coalesce((g->>'last_below')::boolean,false) THEN (g->'raw_d'->>x)::integer END, ds[x+1]) ORDER BY x) INTO top_ds FROM generate_series(0,4) x;
      rolls:=rolls+1;
      FOR i IN 1..5 LOOP
        IF held[i]=0 THEN raw_ds[i]:=public.bozo_die(); top_ds[i]:=raw_ds[i]; ds[i]:=CASE WHEN use_below THEN 7-raw_ds[i] ELSE raw_ds[i] END; rolled:=array_append(rolled,i-1); END IF;
      END LOOP;
      g:=g||jsonb_build_object('d',to_jsonb(ds),'rolls',rolls,'seq',(g->>'seq')::integer+1,'rl',to_jsonb(rolled),'last_below',use_below,'raw_d',to_jsonb(raw_ds),'top_d',to_jsonb(top_ds),'below_armed',false);
      IF cardinality(rolled)=5 AND ds[1]=ALL(ds) AND NOT ((ps->turn_i->'S') ? 'gen') THEN
        ps:=jsonb_set(ps,ARRAY[turn_i::text,'S','gen'],'80'::jsonb);
        ps:=jsonb_set(ps,ARRAY[turn_i::text,'B','gen'],'1'::jsonb);
        g:=g||jsonb_build_object('players',ps,'over',true,'win',jsonb_build_array(turn_i),'reason','GENERAL de boca! 80 pontos');
        r.status:='finished';
      END IF;
    ELSIF p_action='hold' THEN
      IF rolls<1 OR rolls>=3 OR k IS NULL OR k !~ '^[0-4]$' THEN RAISE EXCEPTION 'Dado inválido'; END IF;
      idx:=k::integer+1; group_count:=0; held_count:=0;
      FOR i IN 1..5 LOOP IF ds[i]=ds[idx] THEN group_count:=group_count+1; held_count:=held_count+held[i]; END IF; END LOOP;
      IF held[idx]=0 THEN held_count:=0; END IF;
      FOR i IN 1..5 LOOP
        IF ds[i]=ds[idx] THEN
          held[i]:=CASE WHEN held_count=0 THEN 1 WHEN held_count=group_count AND group_count>1 AND i=idx THEN 1 ELSE 0 END;
        END IF;
      END LOOP;
      g:=jsonb_set(g,'{held}',to_jsonb(held));
    ELSIF p_action='score' THEN
      IF rolls=0 OR k IS NULL OR k NOT IN ('1','2','3','4','5','6','fu','seg','qd','gen') OR (ps->turn_i->'S') ? k
        THEN RAISE EXCEPTION 'Marcação inválida ou já utilizada'; END IF;
      counts:=ARRAY[0,0,0,0,0,0];
      FOREACH i IN ARRAY ds LOOP counts[i]:=counts[i]+1; END LOOP;
      SELECT string_agg(v::text,'' ORDER BY v DESC) INTO shape FROM unnest(counts) v WHERE v>0;
      SELECT string_agg(v::text,'' ORDER BY v) INTO faces FROM unnest(ds) v;
      first_roll:=coalesce(jsonb_array_length(g->'rl'),0)=5;
      IF k~'^[1-6]$' THEN pts:=counts[k::integer]*k::integer;
      ELSIF k='fu' AND shape='32' THEN pts:=CASE WHEN first_roll THEN 15 ELSE 10 END; bonus:=first_roll;
      ELSIF k='seg' AND faces IN ('12345','23456') THEN pts:=CASE WHEN first_roll THEN 25 ELSE 20 END; bonus:=first_roll;
      ELSIF k='qd' AND shape='41' THEN pts:=CASE WHEN first_roll THEN 35 ELSE 30 END; bonus:=first_roll;
      ELSIF k='gen' AND shape='5' THEN pts:=CASE WHEN first_roll THEN 80 ELSE 40 END; bonus:=first_roll;
      END IF;
      ps:=jsonb_set(ps,ARRAY[turn_i::text,'S',k],to_jsonb(pts));
      IF bonus THEN ps:=jsonb_set(ps,ARRAY[turn_i::text,'B',k],'1'::jsonb); END IF;
      g:=jsonb_set(g,'{players}',ps); clear_turn:=true;
    ELSE RAISE EXCEPTION 'Ação inválida';
    END IF;
  END IF;
  IF p_action IN ('score','leave') AND r.status='playing' THEN
    n:=jsonb_array_length(ps); finished:=true;
    FOR i IN 0..n-1 LOOP
      pl:=ps->i;
      IF coalesce(pl->>'left','0')<>'1' THEN
        active_count:=active_count+1;
        IF (SELECT count(*) FROM jsonb_object_keys(pl->'S'))<10 THEN finished:=false; END IF;
        SELECT coalesce(sum(value::integer),0) INTO player_score FROM jsonb_each_text(pl->'S');
        IF player_score>best_score THEN best_score:=player_score; wins:=jsonb_build_array(i);
        ELSIF player_score=best_score THEN wins:=wins||jsonb_build_array(i); END IF;
      END IF;
    END LOOP;
    IF finished OR active_count<=1 THEN
      g:=g||jsonb_build_object('over',true,'win',wins);
      r.status:='finished';
    ELSIF clear_turn THEN
      FOR j IN 1..n LOOP
        i:=(turn_i+j)%n; pl:=ps->i;
        IF coalesce(pl->>'left','0')<>'1' AND (SELECT count(*) FROM jsonb_object_keys(pl->'S'))<10 THEN
          g:=jsonb_set(g,'{turn}',to_jsonb(i)); EXIT;
        END IF;
      END LOOP;
    END IF;
    IF clear_turn THEN g:=g||'{"d":[0,0,0,0,0],"held":[0,0,0,0,0],"rolls":0,"rl":[],"last_below":false,"raw_d":[],"top_d":[0,0,0,0,0],"below_armed":false}'::jsonb; END IF;
  END IF;
  UPDATE public.rooms SET game_state=g,status=r.status,revision=revision+1,game_version=game_version+1,updated_at=now()
    WHERE code=r.code RETURNING * INTO r;
  RETURN to_jsonb(r);
END $function$;

CREATE OR REPLACE FUNCTION public.bozo_rematch(p_code text, p_version bigint, p_choice text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE u text:=auth.uid()::text; r public.rooms%ROWTYPE; roster jsonb; ps jsonb; g jsonb; eligible text[]; ready text[]; person text; host text; paid text[]; starter integer;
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
 starter := bozo_private.next_starter(r.game_state,eligible);
 g:=jsonb_build_object('host',host,'started',true,'players',ps,
   'starter',starter,'turn',starter,'rematch',true,'d','[0,0,0,0,0]'::jsonb,'held','[0,0,0,0,0]'::jsonb,'rolls',0,'seq',0,'rl','[]'::jsonb,'over',false,'win','[]'::jsonb,'mode','online','rm',r.code,'last_below',false,'raw_d','[]'::jsonb,'top_d','[0,0,0,0,0]'::jsonb,'below_armed',false);
 UPDATE public.rooms SET host_id=host,players=roster,game_state=g,status='playing',chip_paid=paid,chip_pot=r.chip_stake*cardinality(paid),chip_settled=false,chip_payouts='{}'::jsonb,rematch_ready=ARRAY[]::text[],created_at=now(),updated_at=now(),revision=revision+1,game_version=game_version+1 WHERE code=r.code RETURNING * INTO r;
 RETURN to_jsonb(r);
EXCEPTION WHEN raise_exception THEN RETURN jsonb_build_object('error',SQLERRM);
 END;
END $function$;
