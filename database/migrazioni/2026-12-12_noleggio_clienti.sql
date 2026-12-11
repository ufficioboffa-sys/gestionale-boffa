-- Clienti del noleggio: si salvano da soli quando prepari un evento, e si riusano scrivendo le prime lettere.
create table if not exists public.mz_clienti (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  chiave text generated always as (lower(btrim(nome))) stored unique,
  telefono text,
  indirizzo text,
  note text,
  creato_il timestamptz not null default now()
);
alter table public.mz_clienti enable row level security;
create policy "staff magazzino" on public.mz_clienti for all to authenticated using (private.puo_magazzino()) with check (private.puo_magazzino());
alter table public.mz_eventi add column if not exists cliente_id uuid references public.mz_clienti(id);
alter table public.mz_eventi add column if not exists telefono text;

-- salva un evento con le sue righe in un colpo solo; il cliente si crea o si aggiorna da solo;
-- se un articolo non basta in qualche giorno, non salva niente
create or replace function public.mz_salva_evento(ev jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare eid uuid := nullif(ev->>'id','')::uuid; r jsonb; manca text; cid uuid; tel text := nullif(btrim(ev->>'telefono'),'');
begin
  if coalesce(trim(ev->>'nome'),'') = '' then raise exception 'Scrivi il nome del cliente.'; end if;
  if (ev->>'dal') is null or (ev->>'al') is null then raise exception 'Scegli le date di consegna e di ritiro.'; end if;
  if (ev->>'al')::date < (ev->>'dal')::date then raise exception 'Il ritiro non può essere prima della consegna.'; end if;
  insert into public.mz_clienti(nome, telefono, indirizzo) values (btrim(ev->>'nome'), tel, nullif(btrim(ev->>'luogo'),''))
  on conflict (chiave) do update set telefono = coalesce(excluded.telefono, public.mz_clienti.telefono), indirizzo = coalesce(public.mz_clienti.indirizzo, excluded.indirizzo)
  returning id into cid;
  if eid is null then
    insert into public.mz_eventi(nome, luogo, dal, al, note, stato, utente, cliente_id, telefono)
    values (trim(ev->>'nome'), nullif(trim(ev->>'luogo'),''), (ev->>'dal')::date, (ev->>'al')::date, nullif(trim(ev->>'note'),''), coalesce(nullif(ev->>'stato',''),'prenotato'), nullif(ev->>'utente',''), cid, tel)
    returning id into eid;
  else
    update public.mz_eventi set nome = trim(ev->>'nome'), luogo = nullif(trim(ev->>'luogo'),''), dal = (ev->>'dal')::date, al = (ev->>'al')::date,
      note = nullif(trim(ev->>'note'),''), stato = coalesce(nullif(ev->>'stato',''), stato), aggiornato_il = now(), utente = coalesce(nullif(ev->>'utente',''), utente),
      cliente_id = cid, telefono = tel
    where id = eid;
    if not found then raise exception 'Evento non trovato.'; end if;
    if ev ? 'righe' then update public.mz_eventi_righe set quantita = 0 where evento_id = eid; end if; -- le righe tolte restano a zero
  end if;
  for r in select value from jsonb_array_elements(coalesce(ev->'righe','[]'::jsonb)) loop
    if coalesce((r->>'quantita')::int,0) > 0 then
      insert into public.mz_eventi_righe(evento_id, articolo_id, quantita) values (eid, (r->>'articolo_id')::uuid, (r->>'quantita')::int)
      on conflict (evento_id, articolo_id) do update set quantita = excluded.quantita;
    end if;
  end loop;
  select string_agg(a.nome || ' (liberi ' || greatest(d.liberi + r2.quantita, 0) || ', chiesti ' || r2.quantita || ')', ', ') into manca
  from public.mz_eventi_righe r2 join public.articoli a on a.id = r2.articolo_id
  join public.mz_disponibili((select dal from public.mz_eventi where id = eid), (select al from public.mz_eventi where id = eid), null) d on d.articolo_id = r2.articolo_id
  where r2.evento_id = eid and r2.quantita > 0 and d.liberi < 0
    and (select stato from public.mz_eventi where id = eid) = 'prenotato';
  if manca is not null then raise exception 'Non bastano per queste date: %', manca; end if;
  return eid;
end $$;
revoke all on function public.mz_salva_evento(jsonb) from public, anon;
grant execute on function public.mz_salva_evento(jsonb) to authenticated;
