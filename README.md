# Boffa Gestionale

Gestionale unico di Boffa Eventi. Un modulo alla volta: oggi **Magazzino noleggio**, poi Ordini delle strutture, Persone e turni.

- **Dati:** Supabase (PostgreSQL), progetto `gestionale-boffa`.
- **App:** pagine statiche (HTML + JavaScript), pubblicate da Vercel. Ogni modifica su questo repository va online da sola.
- **Stile:** lo stesso di Boffa Ordini (nero #111111, grigi #3A3A3A e #A8A8A8, bianco; Josefin Sans e Jost).

## Gestione quotidiana (senza Claude)
- **Articoli, magazzini, categorie, causali:** dall'app, scheda *Gestione*.
- **Aggiungere una persona:** Supabase › Authentication › Users › *Add user* (email e password), poi assegnare il ruolo nella tabella `profili` (Table Editor).
- **Copia dei dati:** app › Gestione › *Scarica una copia dei dati* (JSON con tutte le tabelle).

## File
- `index.html` grafica e struttura
- `app.js` funzionamento dell'app
- `config.js` indirizzo del database e chiave pubblicabile
- `database/` descrizione delle tabelle
