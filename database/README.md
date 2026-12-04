# Database del gestionale (Supabase, progetto `gestionale-boffa`, Francoforte)

Le modifiche al database sono applicate come "migrazioni" e si vedono in Supabase › Database › Migrations.

| Migrazione | Cosa fa |
|---|---|
| `accessi_base` | Tabella `profili`: ogni utente ha un ruolo (amministratore, magazzino, responsabile, struttura). |
| `staffing_ordini_v1` | Staffing: `ord_strutture` (con il codice del link), `ord_ordini` (ogni ordine col suo documento completo `d`, nota interna, nominativi), `ord_push` (telefoni con notifiche), `ord_impostazioni`. Viste in righe e colonne: `ord_v_ordini`, `ord_v_turni`, `ord_v_nominativi`. Accesso solo dal motore `ordini`. |
| `magazzino_noleggio_v1` | Modulo magazzino: luoghi, categorie, articoli, unità, ubicazioni, causali, movimenti; viste `giacenze`, `giacenze_pezzi`, `noleggi_aperti`. Regole di accesso: solo amministratore e magazzino. |

Lo schema di partenza del magazzino è in `magazzino-schema-originale.sql`.

Principio: le giacenze non si scrivono mai a mano, sono la somma dei movimenti.
