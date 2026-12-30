-- Executar com o proprietário das funções, após a migração. Não toca nas salas.
DO $test$
DECLARE
  seats text[] := ARRAY['A','B','C','D'];
  players jsonb;
  game jsonb;
  remaining text[];
  expected text;
  actual integer;
  face integer;
  n integer;
  counts integer[];
BEGIN
  FOR n IN 2..4 LOOP
    SELECT jsonb_agg(jsonb_build_object('id',seats[i]) ORDER BY i)
      INTO players FROM generate_series(1,n) AS i;
    IF bozo_private.next_starter(jsonb_build_object('players',players,'turn',n-1),seats[1:n]) IS DISTINCT FROM 1 THEN
      RAISE EXCEPTION 'Partida antiga deve passar a abertura do primeiro para o segundo';
    END IF;
    FOR first_seat IN 0..n-1 LOOP
      -- Uma vitória imediata pode ocorrer em qualquer turno.
      FOR last_turn IN 0..n-1 LOOP
        game := jsonb_build_object('players',players,'starter',first_seat,'turn',last_turn,'win',jsonb_build_array(last_turn));
        FOR mask IN 0..(1 << n)-1 LOOP
          SELECT array_agg(seats[i] ORDER BY i) INTO remaining
            FROM generate_series(1,n) AS i WHERE mask & (1 << (i-1)) <> 0;
          CONTINUE WHEN coalesce(cardinality(remaining),0)<2;
          SELECT min(id) FILTER (WHERE id > seats[first_seat+1]) INTO expected FROM unnest(remaining) id;
          expected := coalesce(expected,remaining[1]);
          actual := bozo_private.next_starter(game,remaining);
          IF remaining[actual+1] IS DISTINCT FROM expected THEN
            RAISE EXCEPTION 'Rotação incorreta para %, restam %',game,remaining;
          END IF;
        END LOOP;
      END LOOP;
    END LOOP;
  END LOOP;

  -- Verifica os intervalos e a cobertura. Não exige frequências idênticas.
  FOREACH n IN ARRAY ARRAY[2,3,4,6] LOOP
    counts := array_fill(0,ARRAY[n]);
    FOR i IN 1..2048 LOOP
      face := CASE WHEN n=6 THEN public.bozo_die() ELSE bozo_private.draw_index(n)+1 END;
      IF face IS NULL OR face NOT BETWEEN 1 AND n THEN RAISE EXCEPTION 'Sorteio inválido para %',n; END IF;
      counts[face] := counts[face]+1;
    END LOOP;
    IF 0=ANY(counts) THEN RAISE EXCEPTION 'Resultado ausente em %',counts; END IF;
  END LOOP;
END
$test$;
