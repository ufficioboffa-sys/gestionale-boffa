-- chi guida in una giornata di servizi (le auto partono dal punto d'incontro). Solo il motore del gestionale la legge e scrive.
create table if not exists public.ord_giornate (
  data date primary key,
  autisti jsonb not null default '[]'::jsonb,
  aggiornato_il timestamptz not null default now(),
  aggiornato_da text
);
alter table public.ord_giornate enable row level security;
