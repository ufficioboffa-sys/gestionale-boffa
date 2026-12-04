-- Boffa Eventi · Gestionale · Modulo MAGAZZINO NOLEGGIO
-- Database: PostgreSQL (compatibile Supabase). Versione 1 · 4 dicembre 2026
--
-- Principi:
--  * Le giacenze NON si scrivono a mano: sono la somma dei movimenti (come in ogni magazzino serio).
--    Così ogni numero ha una storia e si può sempre ricostruire.
--  * Magazzini e stati "fuori magazzino" (noleggio, manutenzione, smarrito) sono tutti LUOGHI.
--    Un pezzo è sempre in un solo luogo.
--  * Tre modi di gestire un articolo: per pezzo (codice per ogni unità), per modello (solo quantità),
--    a confezione (casse o cartoni con numero fisso di pezzi; le quantità si contano in confezioni).
--  * Anagrafiche (luoghi, categorie, articoli, causali) modificabili dall'utente dall'app.
--  * Nessuna cancellazione fisica di ciò che ha uno storico: si disattiva (campo attivo).

create extension if not exists "pgcrypto";

-- ---------- Tipi ----------
create type tipo_luogo   as enum ('magazzino','noleggio','manutenzione','smarrito','dismesso');
create type tipo_gestione as enum ('pezzo','modello','confezione');
create type tipo_confezione as enum ('cassa','cartone');

-- ---------- Anagrafiche ----------
create table luoghi (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null unique,              -- "Palomonte", "Paestum", "A noleggio"...
  tipo        tipo_luogo not null,
  indirizzo   text,
  ordine      int  not null default 0,
  attivo      boolean not null default true,
  creato_il   timestamptz not null default now()
);

create table categorie (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null unique,                -- "Sedie", "Bicchieri", "Cucina"...
  sigla     char(3) not null unique,             -- "SED", "BIC", "CUC": prima parte del codice
  ordine    int not null default 0,
  attivo    boolean not null default true
);

create table articoli (
  id                    uuid primary key default gen_random_uuid(),
  codice                text not null unique,     -- "SED-CHB": sigla categoria + sigla modello
  nome                  text not null,            -- "Chiavarina Bianca" (come sul sito)
  categoria_id          uuid not null references categorie(id),
  gestione              tipo_gestione not null,
  confezione            tipo_confezione,          -- solo se gestione = 'confezione'
  pezzi_per_confezione  int check (pezzi_per_confezione > 0),
  scorta_minima         int,                      -- per l'avviso "sta finendo"
  foto_url              text,
  url_sito              text,                     -- scheda prodotto su boffaeventi.it
  note                  text,
  attivo                boolean not null default true,
  creato_il             timestamptz not null default now(),
  check ((gestione = 'confezione') = (confezione is not null and pezzi_per_confezione is not null))
);

-- Unità singole: solo per articoli gestiti "per pezzo" (Ofyr, frighi, banconi, gazebo...)
create table unita (
  id           uuid primary key default gen_random_uuid(),
  articolo_id  uuid not null references articoli(id),
  codice       text not null unique,             -- "CUC-OFY-01": è il QR sull'etichetta
  luogo_id     uuid not null references luoghi(id),
  ubicazione   text,                              -- "Area cucine", "Corsia D"
  nota         text,
  attivo       boolean not null default true,
  creato_il    timestamptz not null default now()
);

-- Posizione dentro un luogo per articoli a modello/confezione ("Corsia A", "Scaffale 3")
create table ubicazioni (
  articolo_id  uuid not null references articoli(id),
  luogo_id     uuid not null references luoghi(id),
  ubicazione   text,
  nota         text,                              -- per i luoghi fuori: cliente, guasto...
  primary key (articolo_id, luogo_id)
);

-- Causali: modificabili dall'utente. da_tipi / a_tipo dicono quali movimenti sono permessi.
create table causali (
  id          uuid primary key default gen_random_uuid(),
  codice      text not null unique,               -- "TRA", "NOL", "RIE"...
  nome        text not null,
  descrizione text,
  da_tipi     tipo_luogo[],                        -- null = nessuna origine (carico)
  a_tipo      tipo_luogo,                          -- null = nessuna destinazione
  chiede_cliente  boolean not null default false,
  chiede_rientro  boolean not null default false,
  ordine      int not null default 0,
  attiva      boolean not null default true
);

-- ---------- Movimenti (il cuore) ----------
create table movimenti (
  id               uuid primary key default gen_random_uuid(),
  gruppo_id        uuid,                           -- righe nate insieme (es. un rientro diviso in integri/danneggiati/mancanti)
  data             timestamptz not null default now(),
  causale_id       uuid not null references causali(id),
  articolo_id      uuid not null references articoli(id),
  da_luogo_id      uuid references luoghi(id),     -- null per Carico
  a_luogo_id       uuid references luoghi(id),     -- null per Dismissione definitiva
  quantita         int not null check (quantita > 0), -- pezzi, oppure confezioni se l'articolo è a confezione
  cliente_evento   text,
  rientro_previsto date,
  documento        text,                            -- n. DDT / bolla
  addebito_cliente boolean not null default false,
  nota             text,
  utente           text,                            -- chi l'ha registrato
  check (da_luogo_id is not null or a_luogo_id is not null)
);
create index on movimenti (articolo_id, data desc);
create index on movimenti (rientro_previsto) where rientro_previsto is not null;

-- Per gli articoli "per pezzo": quali unità ha spostato ogni movimento
create table movimenti_unita (
  movimento_id uuid not null references movimenti(id) on delete cascade,
  unita_id     uuid not null references unita(id),
  primary key (movimento_id, unita_id)
);

-- ---------- Giacenze: calcolate, mai scritte a mano ----------
create view giacenze as
select articolo_id, luogo_id, sum(q)::int as quantita
from (
  select articolo_id, a_luogo_id as luogo_id,  quantita as q from movimenti where a_luogo_id  is not null
  union all
  select articolo_id, da_luogo_id as luogo_id, -quantita as q from movimenti where da_luogo_id is not null
) m
group by articolo_id, luogo_id
having sum(q) <> 0;

-- Pezzi equivalenti (confezioni × pezzi per confezione)
create view giacenze_pezzi as
select g.articolo_id, g.luogo_id, g.quantita,
       case when a.gestione = 'confezione' then g.quantita * a.pezzi_per_confezione else g.quantita end as pezzi
from giacenze g join articoli a on a.id = g.articolo_id;

-- Noleggi aperti, con ritardo
create view noleggi_aperti as
select m.*, (m.rientro_previsto < current_date) as in_ritardo
from movimenti m join causali c on c.id = m.causale_id
where c.codice = 'NOL';

-- ---------- Dati iniziali ----------
insert into luoghi (nome, tipo, ordine) values
  ('Palomonte','magazzino',1), ('Paestum','magazzino',2),
  ('A noleggio','noleggio',10), ('In manutenzione','manutenzione',11),
  ('Smarrito','smarrito',12), ('Dismesso','dismesso',13);

insert into causali (codice,nome,descrizione,da_tipi,a_tipo,chiede_cliente,chiede_rientro,ordine) values
  ('CAR','Carico','Nuovi pezzi acquistati o primo inventario.', null, 'magazzino', false,false,1),
  ('TRA','Trasferimento','Da un magazzino all''altro.', '{magazzino}', 'magazzino', false,false,2),
  ('NOL','Uscita noleggio','Esce per un cliente o un evento, con rientro previsto.', '{magazzino}', 'noleggio', true,true,3),
  ('RIE','Rientro','Torna in magazzino: si contano integri, danneggiati e mancanti.', '{noleggio,manutenzione,smarrito}', 'magazzino', false,false,4),
  ('MAN','Manutenzione','Va sistemato: non è noleggiabile finché non rientra.', '{magazzino,noleggio}', 'manutenzione', false,false,5),
  ('SMA','Smarrito','Non si trova o non è rientrato.', '{magazzino,noleggio,manutenzione}', 'smarrito', false,false,6),
  ('DIS','Dismissione','Fuori uso definitivo: esce dall''inventario.', '{magazzino,manutenzione,smarrito}', 'dismesso', false,false,7),
  ('RET','Rettifica inventario','Correzione dopo una conta fisica: in più solo il luogo di arrivo, in meno solo quello di partenza.', '{magazzino}', 'magazzino', false,false,8);

-- ---------- Accesso (Supabase) ----------
-- Attivare Row Level Security su tutte le tabelle e consentire lettura/scrittura
-- solo agli utenti autenticati del gestionale (circolo chiuso). Esempio:
-- alter table articoli enable row level security;
-- create policy "solo staff" on articoli for all to authenticated using (true) with check (true);
