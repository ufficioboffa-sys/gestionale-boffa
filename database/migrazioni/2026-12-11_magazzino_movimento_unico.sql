-- Magazzino: un movimento (con le sue unità e le posizioni) si salva tutto insieme o niente.
-- Se a metà qualcosa va storto (rete, permessi, quantità finite), il database torna com'era.
-- security invoker: valgono le stesse regole di accesso delle tabelle (solo amministratore e magazzino).
create or replace function public.mz_esegui(ops jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare o jsonb; mid uuid; arts uuid[] := '{}';
begin
  for o in select value from jsonb_array_elements(ops) loop
    if o->>'tipo' = 'mov' then
      insert into public.movimenti(causale_id, articolo_id, da_luogo_id, a_luogo_id, quantita, gruppo_id, cliente_evento, rientro_previsto, documento, addebito_cliente, nota, utente)
      values ((o->>'causale_id')::uuid, (o->>'articolo_id')::uuid, nullif(o->>'da_luogo_id','')::uuid, nullif(o->>'a_luogo_id','')::uuid, (o->>'quantita')::int,
              nullif(o->>'gruppo_id','')::uuid, nullif(o->>'cliente_evento',''), nullif(o->>'rientro_previsto','')::date, nullif(o->>'documento',''),
              coalesce((o->>'addebito_cliente')::boolean, false), nullif(o->>'nota',''), nullif(o->>'utente',''))
      returning id into mid;
      insert into public.movimenti_unita(movimento_id, unita_id)
        select mid, x::uuid from jsonb_array_elements_text(coalesce(o->'unita', '[]'::jsonb)) x;
      arts := arts || (o->>'articolo_id')::uuid;
    elsif o->>'tipo' = 'unita' then
      update public.unita set luogo_id = (o->>'luogo_id')::uuid, ubicazione = nullif(o->>'ubicazione','') where id = (o->>'id')::uuid;
    elsif o->>'tipo' = 'pos' then
      insert into public.ubicazioni(articolo_id, luogo_id, ubicazione) values ((o->>'articolo_id')::uuid, (o->>'luogo_id')::uuid, nullif(o->>'ubicazione',''))
      on conflict (articolo_id, luogo_id) do update set ubicazione = excluded.ubicazione;
    else
      raise exception 'Operazione sconosciuta';
    end if;
  end loop;
  -- nessuna giacenza può andare sotto zero (succede se due persone spostano gli stessi pezzi insieme)
  if exists (select 1 from public.giacenze g where g.articolo_id = any(arts) and g.quantita < 0) then
    raise exception 'Quantità non più disponibile: qualcuno ha appena spostato questi pezzi. Ricarica e riprova.';
  end if;
end $$;
revoke all on function public.mz_esegui(jsonb) from public, anon;
grant execute on function public.mz_esegui(jsonb) to authenticated;
