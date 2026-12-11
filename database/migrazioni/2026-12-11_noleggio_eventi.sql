-- Noleggio: eventi che bloccano i pezzi per le loro date.
-- Un evento (cliente o festa) va dal giorno di consegna al giorno di ritiro e prenota quantità di articoli.
-- Quantità nella stessa unità delle giacenze: pezzi, oppure casse/cartoni per gli articoli a confezione.
-- Disponibili in un giorno = pezzi di proprietà utilizzabili (magazzini + a noleggio) − prenotati negli eventi attivi di quel giorno.
create table if not exists public.mz_eventi (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  luogo text,
  dal date not null,
  al date not null,
  note text,
  stato text not null default 'prenotato' check (stato in ('prenotato','uscito','rientrato','annullato')),
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  utente text,
  check (al >= dal)
);
create table if not exists public.mz_eventi_righe (
  evento_id uuid not null references public.mz_eventi(id) on delete cascade,
  articolo_id uuid not null references public.articoli(id),
  quantita integer not null check (quantita >= 0),
  primary key (evento_id, articolo_id)
);
alter table public.mz_eventi enable row level security;
alter table public.mz_eventi_righe enable row level security;
create policy "staff magazzino" on public.mz_eventi for all to authenticated using (private.puo_magazzino()) with check (private.puo_magazzino());
create policy "staff magazzino" on public.mz_eventi_righe for all to authenticated using (private.puo_magazzino()) with check (private.puo_magazzino());

-- quanti pezzi di ogni articolo sono liberi in tutti i giorni da dal ad al (il giorno più pieno decide)
create or replace function public.mz_disponibili(p_dal date, p_al date, p_escludi uuid default null)
returns table(articolo_id uuid, totale integer, prenotati integer, liberi integer)
language sql stable security invoker set search_path = '' as $$
  with tot as (
    select g.articolo_id, sum(g.quantita)::int as totale
    from public.giacenze g join public.luoghi l on l.id = g.luogo_id
    where l.tipo in ('magazzino','noleggio') group by g.articolo_id
  ), giorni as (select d::date as giorno from generate_series(p_dal, p_al, interval '1 day') d),
  uso as (
    select r.articolo_id, gi.giorno, sum(r.quantita)::int as q
    from public.mz_eventi e join public.mz_eventi_righe r on r.evento_id = e.id
    join giorni gi on gi.giorno between e.dal and e.al
    where e.stato in ('prenotato','uscito') and (p_escludi is null or e.id <> p_escludi) and r.quantita > 0
    group by r.articolo_id, gi.giorno
  ), picco as (select articolo_id, max(q)::int as prenotati from uso group by articolo_id)
  select a.id, coalesce(t.totale,0), coalesce(p.prenotati,0), coalesce(t.totale,0) - coalesce(p.prenotati,0)
  from public.articoli a left join tot t on t.articolo_id = a.id left join picco p on p.articolo_id = a.id
  where a.attivo
$$;
revoke all on function public.mz_disponibili(date, date, uuid) from public, anon;
grant execute on function public.mz_disponibili(date, date, uuid) to authenticated;

-- salva un evento con le sue righe in un colpo solo; se un articolo non basta in qualche giorno, non salva niente
create or replace function public.mz_salva_evento(ev jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare eid uuid := nullif(ev->>'id','')::uuid; r jsonb; manca text;
begin
  if coalesce(trim(ev->>'nome'),'') = '' then raise exception 'Scrivi il nome del cliente o dell''evento.'; end if;
  if (ev->>'dal') is null or (ev->>'al') is null then raise exception 'Scegli le date di consegna e di ritiro.'; end if;
  if (ev->>'al')::date < (ev->>'dal')::date then raise exception 'Il ritiro non può essere prima della consegna.'; end if;
  if eid is null then
    insert into public.mz_eventi(nome, luogo, dal, al, note, stato, utente)
    values (trim(ev->>'nome'), nullif(trim(ev->>'luogo'),''), (ev->>'dal')::date, (ev->>'al')::date, nullif(trim(ev->>'note'),''), coalesce(nullif(ev->>'stato',''),'prenotato'), nullif(ev->>'utente',''))
    returning id into eid;
  else
    update public.mz_eventi set nome = trim(ev->>'nome'), luogo = nullif(trim(ev->>'luogo'),''), dal = (ev->>'dal')::date, al = (ev->>'al')::date,
      note = nullif(trim(ev->>'note'),''), stato = coalesce(nullif(ev->>'stato',''), stato), aggiornato_il = now(), utente = coalesce(nullif(ev->>'utente',''), utente)
    where id = eid;
    if not found then raise exception 'Evento non trovato.'; end if;
    update public.mz_eventi_righe set quantita = 0 where evento_id = eid; -- le righe tolte restano a zero
  end if;
  for r in select value from jsonb_array_elements(coalesce(ev->'righe','[]'::jsonb)) loop
    if coalesce((r->>'quantita')::int,0) > 0 then
      insert into public.mz_eventi_righe(evento_id, articolo_id, quantita) values (eid, (r->>'articolo_id')::uuid, (r->>'quantita')::int)
      on conflict (evento_id, articolo_id) do update set quantita = excluded.quantita;
    end if;
  end loop;
  -- controllo: con questo evento, nessun articolo va oltre i pezzi che abbiamo
  select string_agg(a.nome || ' (liberi ' || greatest(d.liberi + r2.quantita, 0) || ', chiesti ' || r2.quantita || ')', ', ') into manca
  from public.mz_eventi_righe r2 join public.articoli a on a.id = r2.articolo_id
  join public.mz_disponibili((select dal from public.mz_eventi where id = eid), (select al from public.mz_eventi where id = eid), null) d on d.articolo_id = r2.articolo_id
  where r2.evento_id = eid and r2.quantita > 0 and d.liberi < 0
    and (select stato from public.mz_eventi where id = eid) in ('prenotato','uscito');
  if manca is not null then raise exception 'Non bastano per queste date: %', manca; end if;
  return eid;
end $$;
revoke all on function public.mz_salva_evento(jsonb) from public, anon;
grant execute on function public.mz_salva_evento(jsonb) to authenticated;
