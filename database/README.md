# Database del gestionale (Supabase, progetto `gestionale-boffa`, Francoforte)

Le modifiche al database sono applicate come "migrazioni" e si vedono in Supabase › Database › Migrations.

| Migrazione | Cosa fa |
|---|---|
| `accessi_base` | Tabella `profili`: ogni utente ha un ruolo (amministratore, magazzino, responsabile, struttura). |
| `magazzino_noleggio_v1` | Modulo magazzino: luoghi, categorie, articoli, unità, ubicazioni, causali, movimenti; viste `giacenze`, `giacenze_pezzi`, `noleggi_aperti`. Regole di accesso: solo amministratore e magazzino. |

Lo schema di partenza del magazzino è in `magazzino-schema-originale.sql`.

Principio: le giacenze non si scrivono mai a mano, sono la somma dei movimenti.
