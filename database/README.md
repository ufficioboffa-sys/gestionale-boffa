# Database del gestionale (Supabase, progetto `gestionale-boffa`, Francoforte)

Le modifiche al database sono applicate come "migrazioni" e si vedono in Supabase › Database › Migrations.

| Migrazione | Cosa fa |
|---|---|
| `accessi_base` | Tabella `profili`: ogni utente ha un ruolo (amministratore, magazzino, responsabile, struttura). |
| `staffing_ordini_v1` | Staffing: `ord_strutture` (con il codice del link), `ord_ordini` (ogni ordine col suo documento completo `d`, nota interna, nominativi), `ord_push` (telefoni con notifiche), `ord_impostazioni`. Viste in righe e colonne: `ord_v_ordini`, `ord_v_turni`, `ord_v_nominativi`. Accesso solo dal motore `ordini`. |
| `magazzino_noleggio_v1` | Modulo magazzino: luoghi, categorie, articoli, unità, ubicazioni, causali, movimenti; viste `giacenze`, `giacenze_pezzi`, `noleggi_aperti`. Regole di accesso: solo amministratore e magazzino. |

Lo schema di partenza del magazzino è in `magazzino-schema-originale.sql`.

Principio: le giacenze non si scrivono mai a mano, sono la somma dei movimenti.
| `sicurezza_funzioni_private` | Funzioni dei ruoli spostate nello schema `private`, non raggiungibili dall'esterno. |
| `magazzino_movimento_unico` | Funzione `mz_esegui`: un movimento si salva tutto insieme o niente, e nessuna giacenza va sotto zero. File in `migrazioni/`. |
| `copie_sicurezza_settimanali` | Copia automatica di tutti i dati ogni domenica (`private.copie`), scaricabile da Staffing › Strutture. |
| `staffing_autisti_giornata` | Tabella `ord_giornate`: chi guida in ogni giornata. |
