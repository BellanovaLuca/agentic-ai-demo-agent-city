# Agent City — Simulazione Multi-Agente con LLM Orchestrator

Webapp dimostrativa di **AI agentica**: un agente "Orchestrator" guidato da un LLM
(Gemini) si muove in una città pixel-art, raggiunge altri agenti specialisti e
collabora con loro per portare a termine un obiettivo dato dall'utente.

Pensata come demo live per presentazioni: il flusso di ragionamento dell'LLM,
le chiamate ai tool e le decisioni vengono mostrati in tempo reale a fianco
della mappa.

---

## Cosa fa

L'utente inserisce un obiettivo (es. *"Pianifica un evento di lancio prodotto"*).
L'Orchestrator decide passo per passo a quale specialista rivolgersi, si sposta
fisicamente nell'edificio corrispondente, dialoga con lo specialista e raccoglie
il risultato. Quando l'obiettivo è raggiunto, torna a casa e produce un report
finale.

**Specialisti disponibili (10):**

| Edificio     | Agente        | Ruolo                                                              | Tool reale      |
| ------------ | ------------- | ------------------------------------------------------------------ | --------------- |
| Biblioteca   | `RESEARCHER`  | Cerca informazioni aggiornate sul web                              | `google_search` |
| Studio       | `WRITER`      | Trasforma materiali in testi chiari (annunci, sommari, paragrafi)  | —               |
| Laboratorio  | `CODER`       | Scrive ed esegue codice JS in sandbox                              | `js_sandbox`    |
| Tribunale    | `CRITIC`      | Valuta proposte, identifica rischi, fa fact-checking               | —               |
| Osservatorio | `ANALYST`     | Calcoli, stime numeriche, KPI e ordini di grandezza                | —               |
| Atelier      | `DESIGNER`    | Direzione visiva, palette, mood, riferimenti stilistici            | —               |
| Cittadella   | `STRATEGIST`  | Posizionamento, scenari, mosse prioritarie e vantaggio competitivo | —               |
| Borsa        | `ECONOMIST`   | Mercato, pricing, business model, unit economics e ROI             | —               |
| Officina     | `ENGINEER`    | Architettura tecnica, fattibilità, stima sforzo e rischi tech      | —               |
| Notaio       | `LEGAL`       | Compliance, GDPR, AI Act, IP e rischi contrattuali                 | —               |

---

## Stack

- **React 18 + Vite + TypeScript**
- **SVG inline** per la città silhouette notturna, l'agente e le animazioni
- **Zustand** per lo stato applicativo
- **TailwindCSS** + inline styles editoriali (Cormorant Garamond + JetBrains Mono)
- **Google Gemini API** (`@google/generative-ai`) come LLM dell'Orchestrator e degli specialisti

---

## Setup

Requisiti: **Node.js ≥ 18** e una **chiave API Gemini**
(ottenibile gratis su [Google AI Studio](https://aistudio.google.com/apikey)).

```bash
# 1. Installa le dipendenze
npm install

# 2. Crea il file .env partendo dall'esempio
cp .env.example .env
# poi apri .env e incolla la tua chiave in VITE_GEMINI_API_KEY

# 3. Avvia in dev mode
npm run dev
```

L'app sarà raggiungibile su `http://localhost:5173`.

### Comandi disponibili

| Comando             | Cosa fa                                |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Avvia il dev server con hot reload     |
| `npm run build`     | Type-check + build di produzione       |
| `npm run preview`   | Serve la build di produzione localmente |
| `npm run typecheck` | Esegue solo il type-check (senza build) |

---

## Struttura del progetto

```
src/
├── agents/        # Orchestrator, specialisti, tipi e metadati
├── city/          # CityView side-view, silhouette, agente, layout
├── llm/           # Client Gemini e prompt template
├── store/         # Zustand store della missione
├── tools/         # Tool a disposizione degli specialisti (es. eval JS)
└── ui/            # Pannelli React: log agenti, mission control, report
```

---

## Come funziona il loop dell'Orchestrator

1. L'utente fornisce un obiettivo.
2. L'Orchestrator chiama Gemini con un prompt strutturato e riceve una decisione
   in JSON: `{ action: "GO_TO" | "RETURN_HOME" | "FINISH", target?, ... }`.
3. Animazione di walk verso l'edificio scelto sulla skyline.
4. All'arrivo, dialogo con lo specialista (nuova call Gemini con il system prompt
   del ruolo).
5. Lo specialista può usare i tool a sua disposizione (es. esecuzione JS in
   sandbox).
6. Il risultato torna all'Orchestrator, che decide la mossa successiva.
7. Quando l'obiettivo è raggiunto, l'Orchestrator torna a casa e mostra il
   report finale.

Tutte le risposte JSON dell'LLM sono visibili nel pannello log: è una scelta
didattica per il pubblico della demo.

---

## Note

- **Chiavi API**: solo `.env.example` è tracciato dal repository. Il file `.env`
  è in `.gitignore` — non committare mai chiavi reali.
- **Rate limiting**: c'è un'attesa minima tra una call e l'altra a Gemini per
  non saturare l'API.
- **Costo**: il modello di default è `gemini-2.0-flash`, scelto per velocità e
  basso costo. Modificabile via `VITE_GEMINI_MODEL`.
