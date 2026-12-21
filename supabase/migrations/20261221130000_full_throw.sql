DO $migration$
DECLARE src text := pg_get_functiondef('public.bozo_action_core(text,text,bigint,text)'::regprocedure);
BEGIN
 IF strpos(src,'first_roll:=rolls=1;')=0 OR strpos(src,'IF rolls=1 AND ds[1]=ALL(ds)')=0 THEN
  RAISE EXCEPTION 'Unexpected game logic';
 END IF;
 src:=replace(src,'first_roll:=rolls=1;', $rule$first_roll:=coalesce(jsonb_array_length(g->'rl'),0)=5;$rule$);
 EXECUTE replace(src,'IF rolls=1 AND ds[1]=ALL(ds)','IF cardinality(rolled)=5 AND ds[1]=ALL(ds)');
END $migration$;
