-- Fiche d'un joueur (2 décembre 2026, demande de Maxime : « inspecter un profil » depuis une session ou ses potes).
-- Une seule fonction, `fiche_joueur`, qui décide ce qu'on voit selon la relation :
--   · quelqu'un qu'on a croisé (une session passée ou à venir en commun) : prénom, les sports de vos sessions
--     communes, ce que vous avez joué ensemble ;
--   · un pote : en plus sa photo, « dispo ce soir », tous ses sports, sa prochaine session (7 jours),
--     vos potes en commun, depuis quand vous êtes potes.
-- Personne d'autre : rien (null). Bloquer coupe tout, dans les deux sens. Ne supprime rien.

create function public.fiche_joueur(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  moi uuid := (select auth.uid());
  est_pote boolean;
  prof record;
begin
  if moi is null or p_id is null or p_id = moi then
    return null;
  end if;
  if exists (
    select 1 from public.blocages b
    where (b.bloqueur_id = moi and b.bloque_id = p_id) or (b.bloqueur_id = p_id and b.bloque_id = moi)
  ) then
    return null;
  end if;

  est_pote := private.sont_potes(moi, p_id);
  if not est_pote and not exists (
    select 1 from public.participations a
    join public.participations b on b.session_id = a.session_id
    where a.joueur_id = moi and b.joueur_id = p_id
  ) then
    return null;
  end if;

  select p.prenom, p.photo into prof from public.profils p where p.id = p_id;
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'relation', case when est_pote then 'pote' else 'croise' end,
    'prenom', prof.prenom,
    'photo', case
      when est_pote and prof.photo is not null and not private.photo_cachee(p_id)
        and not exists (
          select 1 from public.signalements g
          where g.cible = 'photo' and g.cible_id = p_id and g.auteur_id = moi
        )
      then prof.photo end,
    'dispo', est_pote and coalesce((select d.jusqu_a > now() from public.dispos d where d.joueur_id = p_id), false),
    'depuis', case when est_pote then (
      select greatest(r1.cree_le, r2.cree_le)
      from public.rejouer r1
      join public.rejouer r2 on r2.choisisseur_id = r1.choisi_id and r2.choisi_id = r1.choisisseur_id
      where r1.choisisseur_id = moi and r1.choisi_id = p_id
    ) end,
    -- Les sports : ceux de toutes ses sessions pour un pote, seulement ceux de vos sessions communes sinon
    'sports', coalesce((
      select jsonb_agg(x.sport order by x.n desc, x.sport)
      from (
        select s.sport, count(*) as n
        from public.participations pa
        join public.sessions s on s.id = pa.session_id
        where pa.joueur_id = p_id and s.annulee_le is null
          and (est_pote or exists (
            select 1 from public.participations m where m.session_id = s.id and m.joueur_id = moi
          ))
        group by s.sport
        order by count(*) desc, s.sport
        limit 4
      ) x
    ), '[]'::jsonb),
    -- Ce que vous avez joué ensemble (sessions terminées, pas annulées)
    'ensemble', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'sport', e.sport, 'titre', e.titre, 'lieu', e.lieu, 'debut', e.debut) order by e.debut desc)
      from (
        select s.id, s.sport, s.titre, s.lieu, s.debut
        from public.sessions s
        join public.participations a on a.session_id = s.id and a.joueur_id = moi
        join public.participations b on b.session_id = s.id and b.joueur_id = p_id
        where s.annulee_le is null and s.fin <= now()
        order by s.debut desc
        limit 5
      ) e
    ), '[]'::jsonb),
    -- Vos potes en commun : seulement entre potes, et seulement des gens qu'on connaît déjà (nos potes)
    'communs', case when est_pote then coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'prenom', p.prenom) order by p.prenom)
      from public.profils p
      where p.id <> moi and p.id <> p_id
        and private.sont_potes(moi, p.id) and private.sont_potes(p_id, p.id)
    ), '[]'::jsonb) else '[]'::jsonb end,
    -- Sa prochaine session (7 jours), pas annulée, pas d'un organisateur avec qui il y a un blocage
    'prochain', case when est_pote then (
      select jsonb_build_object(
        'session_id', s.id, 'sport', s.sport, 'titre', s.titre, 'lieu', s.lieu,
        'debut', s.debut, 'fin', s.fin,
        'organise', s.organisateur_id = p_id,
        'joueurs', s.joueurs,
        'inscrits', (select count(*) from public.participations x where x.session_id = s.id),
        'j_y_suis', exists (select 1 from public.participations x where x.session_id = s.id and x.joueur_id = moi)
      )
      from public.participations pa
      join public.sessions s on s.id = pa.session_id
      where pa.joueur_id = p_id
        and s.annulee_le is null
        and s.fin > now() and s.debut < now() + interval '7 days'
        and not exists (
          select 1 from public.blocages b
          where (b.bloqueur_id = moi and b.bloque_id = s.organisateur_id)
             or (b.bloqueur_id = s.organisateur_id and b.bloque_id = moi)
        )
      order by s.debut
      limit 1
    ) end
  );
end;
$$;
revoke all on function public.fiche_joueur(uuid) from public, anon;
grant execute on function public.fiche_joueur(uuid) to authenticated;
