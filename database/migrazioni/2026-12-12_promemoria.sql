-- Promemoria automatici: ogni ora il database chiama la funzione "ordini" (/promemoria).
-- La funzione decide l'ora giusta (19 per il team, 10 per le strutture, ora italiana) e manda ogni promemoria una volta sola al giorno.
-- La chiamata porta un segreto casuale salvato in ord_impostazioni (leggibile solo dal server).
insert into public.ord_impostazioni(k, v)
values ('cron_segreto', to_jsonb(encode(extensions.gen_random_bytes(32), 'hex')))
on conflict (k) do nothing;

select cron.schedule('promemoria', '0 * * * *', $$
  select net.http_post(
    url := 'https://hhsnpawmcvidqcvmjcot.supabase.co/functions/v1/ordini/promemoria',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', (select v #>> '{}' from public.ord_impostazioni where k = 'cron_segreto')),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000)
$$);
