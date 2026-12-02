-- Tests de la fiche d'un joueur (2 décembre 2026). Même principe que potes.sql : à coller dans le SQL Editor,
-- crée de faux comptes, vérifie chaque règle en se mettant à la place d'un compte connecté,
-- puis ANNULE TOUT avec une erreur « BILAN ». À lancer après la migration 20261202000000_fiche_joueur.sql.
do $tests$
declare
  a uuid := gen_random_uuid(); -- organisatrice, pote de b
  b uuid := gen_random_uuid(); -- pote de a
  c uuid := gen_random_uuid(); -- a joué une fois avec a, pas pote
  d uuid := gen_random_uuid(); -- n'a jamais joué avec personne
  s uuid := gen_random_uuid(); -- foot terminé hier (a, b, c)
  s2 uuid := gen_random_uuid(); -- padel de a demain
  f jsonb; n int;
  bilan text := '';
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, u || '@test.invalid', jsonb_build_object('prenom', 'Test') from unnest(array[a, b, c, d]) u;
  insert into public.profils (id, prenom) select u, 'Test' from unnest(array[a, b, c, d]) u on conflict do nothing;
  insert into public.sessions (id, organisateur_id, sport, titre, lieu, lat, lng, debut, fin, joueurs)
  values (s, a, 'foot', 'Test', 'Test', 50.84, 4.35, now() - interval '1 day 2 hours', now() - interval '1 day', 6),
         (s2, a, 'padel', 'Test', 'Test', 50.84, 4.35, now() + interval '1 day', now() + interval '1 day 90 minutes', 4);
  insert into public.participations (session_id, joueur_id)
  values (s, a), (s, b), (s, c), (s2, a) on conflict do nothing;
  insert into public.rejouer (choisisseur_id, choisi_id) values (a, b), (b, a);

  -- ——— b (pote de a) ———
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  f := public.fiche_joueur(a);
  bilan := bilan || case when f ->> 'relation' = 'pote' then '✓' else '✗' end || ' b voit a comme pote' || E'\n';
  bilan := bilan || case when f -> 'prochain' ->> 'session_id' = s2::text then '✓' else '✗' end || ' b voit la prochaine session de a' || E'\n';
  bilan := bilan || case when jsonb_array_length(f -> 'ensemble') = 1 then '✓' else '✗' end || ' b voit 1 session jouée avec a' || E'\n';
  bilan := bilan || case when jsonb_array_length(f -> 'sports') = 2 then '✓' else '✗' end || ' b voit les 2 sports de a (foot, padel)' || E'\n';
  f := public.fiche_joueur(c);
  bilan := bilan || case when f ->> 'relation' = 'croise' then '✓' else '✗' end || ' b voit c comme croisé' || E'\n';
  bilan := bilan || case when f -> 'prochain' = 'null'::jsonb or f -> 'prochain' is null then '✓' else '✗' end || ' pas de prochaine session pour un croisé' || E'\n';
  bilan := bilan || case when f -> 'photo' = 'null'::jsonb or f -> 'photo' is null then '✓' else '✗' end || ' pas de photo pour un croisé' || E'\n';
  f := public.fiche_joueur(d);
  bilan := bilan || case when f is null then '✓' else '✗' end || ' b ne voit pas d (jamais croisé)' || E'\n';
  f := public.fiche_joueur(b);
  bilan := bilan || case when f is null then '✓' else '✗' end || ' on n’ouvre pas sa propre fiche' || E'\n';
  execute 'reset role';

  -- ——— c (croisé de a) : voit a sans ses détails de pote ———
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  f := public.fiche_joueur(a);
  bilan := bilan || case when f ->> 'relation' = 'croise' then '✓' else '✗' end || ' c voit a comme croisée' || E'\n';
  bilan := bilan || case when jsonb_array_length(f -> 'sports') = 1 then '✓' else '✗' end || ' c ne voit que le foot de a (session commune)' || E'\n';
  bilan := bilan || case when f -> 'prochain' = 'null'::jsonb or f -> 'prochain' is null then '✓' else '✗' end || ' c ne voit pas le padel de demain' || E'\n';
  execute 'reset role';

  -- ——— d ne voit personne ———
  perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  bilan := bilan || case when public.fiche_joueur(a) is null then '✓' else '✗' end || ' d ne voit pas a' || E'\n';
  execute 'reset role';

  -- ——— bloquer coupe la fiche dans les deux sens ———
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.blocages (bloque_id) values (a);
  bilan := bilan || case when public.fiche_joueur(a) is null then '✓' else '✗' end || ' b a bloqué a : plus de fiche' || E'\n';
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  bilan := bilan || case when public.fiche_joueur(b) is null then '✓' else '✗' end || ' dans les deux sens' || E'\n';
  execute 'reset role';

  -- ——— sans compte ———
  execute 'set local role anon';
  begin
    perform public.fiche_joueur(a);
    bilan := bilan || '✗ anon peut appeler fiche_joueur' || E'\n';
  exception when insufficient_privilege then
    bilan := bilan || '✓ anon ne peut pas appeler fiche_joueur' || E'\n';
  end;
  execute 'reset role';

  raise exception E'BILAN (tout est annulé)\n%', bilan;
end;
$tests$;
