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
