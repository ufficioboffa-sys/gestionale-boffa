# Boffa Gestionale

Gestionale unico di Boffa Eventi. Moduli attivi: **Staffing** (ordini delle strutture, area del titolare e aree riservate) e **Magazzino noleggio**. Prossimi: accessi personali delle strutture, Persone e turni.

- **Dati:** Supabase (PostgreSQL), progetto `gestionale-boffa`.
- **App:** pagine statiche (HTML + JavaScript), pubblicate da Vercel. Ogni modifica su questo repository va online da sola.
- **Stile:** lo stesso di Boffa Ordini (nero #111111, grigi #3A3A3A e #A8A8A8, bianco; Josefin Sans e Jost).

## Gestione quotidiana (senza Claude)
- **Articoli, magazzini, categorie, causali:** dall'app, scheda *Gestione*.
- **Aggiungere una persona del team:** Staffing › Strutture › *Accessi al gestionale* › *Aggiungi una persona*: si copia il link d'invito, la persona sceglie email e password. Ruoli: *amministratore* (al massimo due, titolare compreso) o *solo ordini* (vede solo Ordini e Calendario).
- **Accesso di una struttura:** Strutture › scheda della struttura › *Link d'iscrizione*: la struttura apre il link e sceglie la sua email e password (link valido 14 giorni, una volta sola). In alternativa il titolare crea lui email e password.
- **Persone:** menu Gestionale › *Persone*. Ogni nome scritto in una lista nominativi entra da solo nella tabella `persone`; conta dei turni per persona e per struttura, filtri e file Excel.
- Il ruolo si può sempre correggere a mano nella tabella `profili` (valori: amministratore, ordini, struttura, magazzino). Inviti: tabella `ord_inviti` (il link è salvato solo come impronta sha256).
- **Copia dei dati:** app › Gestione › *Scarica una copia dei dati* (JSON con tutte le tabelle).

## Indirizzi
- `/` ingresso con email e password → Staffing (titolare)
- `/magazzino/` Magazzino noleggio
- `/s/CODICE` area riservata di una struttura (link segreto, stesso codice del vecchio plugin)

## File
- `index.html`, `avvio.js` ingresso e area del titolare
- `s.html`, `struttura.js` area riservata delle strutture
- `ordini/` interfaccia Staffing (stessa del plugin Boffa Ordini v2.8)
- `magazzino/` interfaccia Magazzino
- `supabase/functions/ordini/` motore Staffing (regole degli ordini, notifiche app)
- `sw.js` notifiche e funzionamento con rete debole
- `config.js` indirizzo del database e chiave pubblicabile
- `database/` descrizione delle tabelle
- `accesso.js`, `accesso.css` accesso comune (email e password, ruolo)
- `vendor/supabase.js` libreria del database ridotta (solo accesso e tabelle), `fonts/` font del brand
- `css/gestionale.min.css`, `*.min.js` versioni compresse generate da `build.py`

## Dopo ogni modifica al codice
Lanciare `python3 build.py` prima del commit: comprime i file e aggiorna le impronte `?v=…`.
Il telefono tiene in memoria i file e li riscarica solo quando l'impronta cambia, così l'app si apre subito.
Le pagine si aprono con l'ultima copia dei dati salvata sul dispositivo e si aggiornano da sole in pochi istanti.
