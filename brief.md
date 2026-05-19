# Progetto: Agent City — Simulazione Multi-Agente con LLM Orchestrator

## Obiettivo
Costruire una webapp dimostrativa dove un agente "Orchestrator" guidato da LLM 
(Gemini) si muove in una città pixel-art per raggiungere altri agenti specialisti 
e completare un obiettivo dato dall'utente. Demo live per presentazione aziendale 
sulla AI agentica.

## Stack tecnico
- Frontend: React + Vite + TypeScript
- Canvas: Phaser 3 (ottimo per pixel art e movimento a griglia)
- LLM: Google Gemini API (gemini-2.0-flash per velocità)
- Styling: TailwindCSS per UI laterale
- State: Zustand (semplice, reattivo)
- Asset pixel art: usare set free da itch.io (Modern Interiors / Cute Fantasy)
  oppure generare placeholder con tile colorati 32x32

## Struttura città (mappa griglia 30x20 tile da 32px)
Edifici (ognuno = un agente specialista):
- 🏛️ Biblioteca → RESEARCHER (cerca info, web search)
- ✍️ Studio → WRITER (scrive testi, sintetizza)
- 🔬 Laboratorio → CODER (scrive ed esegue codice)
- ⚖️ Tribunale → CRITIC (valuta, fa fact-checking)
- 📊 Osservatorio → ANALYST (calcoli, statistiche, grafici)
- 🎨 Atelier → DESIGNER (genera descrizioni visive, mood)
- 🏠 Casa Orchestrator (punto di partenza)
- 🌳 Parco/Piazza centrale (per incontri tra agenti)

## Loop dell'Orchestrator (questo è il cuore)
1. Riceve obiettivo dall'utente (es. "Pianifica un evento di lancio prodotto")
2. Chiama Gemini con prompt strutturato → decide PRIMA AZIONE
   Output JSON: { action: "GO_TO", target: "RESEARCHER", reason: "..." }
3. Animazione walk verso edificio (pathfinding A* sulla griglia)
4. All'arrivo: dialogo con specialista (altra call Gemini con ruolo dello specialista)
5. Specialista può usare tool (web search reale, esecuzione codice in sandbox JS)
6. Risultato torna all'Orchestrator → nuova decisione (continua, vai altrove, termina)
7. Ripete finché l'obiettivo non è raggiunto, poi torna a Casa con report finale

## UI Layout
┌─────────────────────────────────────┬──────────────────┐
│                                     │ MISSION CONTROL  │
│         CITTÀ PIXEL ART             │ • Obiettivo      │
│         (Phaser canvas)             │ • Stato corrente │
│                                     │ • Step counter   │
│         Agenti con sprite           │                  │
│         Bolle di pensiero animate   ├──────────────────┤
│         Path visualizzato           │ AGENT LOG (live) │
│                                     │ • Pensieri       │
│                                     │ • Tool calls     │
│                                     │ • Risultati      │
│                                     │ • Decisioni      │
│                                     │                  │
├─────────────────────────────────────┴──────────────────┤
│ [Input obiettivo utente] [START] [PAUSE] [SPEED 1x|2x|4x]│
└────────────────────────────────────────────────────────┘

## Feature must-have (versione weekend completa)
- [ ] Mappa pixel art con 6+ edifici, alberi, strade
- [ ] Sprite Orchestrator con 4 direzioni animate (up/down/left/right)
- [ ] Pathfinding A* per movimento naturale
- [ ] Bolla di pensiero sopra agente quando "pensa" (LLM call in corso)
- [ ] Sistema di chiamata Gemini con structured output (JSON schema)
- [ ] Ogni specialista ha system prompt diverso e tool diversi
- [ ] Tool reali: web search (Tavily o SerpAPI), eval JS in sandbox iframe
- [ ] Log strutturato side-panel con timeline azioni
- [ ] Stato visivo agenti: idle (fermo), thinking (bolla), talking (icona), walking
- [ ] Replay finale del percorso completo
- [ ] Salvataggio missioni in localStorage per riusarle in demo

## Feature wow (se avanza tempo)
- [ ] Effetti particellari quando due agenti "consultano" (scintille)
- [ ] Day/night cycle che cambia con la durata della missione
- [ ] Audio retro chiptune di sottofondo + SFX (footsteps, ding)
- [ ] Mini-mappa in alto a destra
- [ ] Modalità "narrator" che racconta a voce alta (Web Speech API) cosa accade

## Prompt template Orchestrator (esempio)
SYSTEM:
"Sei l'Orchestrator di Agent City. Il tuo compito è raggiungere un obiettivo 
delegando a specialisti. Specialisti disponibili: RESEARCHER, WRITER, CODER, 
CRITIC, ANALYST, DESIGNER. Per ogni passo decidi UNA azione.
Rispondi SEMPRE in JSON valido:
{ action: 'GO_TO'|'RETURN_HOME'|'FINISH', target?: string, 
  message_to_specialist?: string, reasoning: string, progress: 0-100 }"

USER: "Obiettivo: {obiettivo_utente}. Storia azioni finora: {log}. 
       Prossima mossa?"

## Setup iniziale per Claude Code
1. Inizializza progetto Vite + React + TS
2. Installa: phaser, zustand, @google/generative-ai, tailwindcss
3. Crea struttura cartelle: /src/{city,agents,llm,ui,tools,store}
4. Implementa prima il loop logico senza grafica (console.log)
5. Poi aggiungi Phaser e sprite
6. Infine UI laterale e polish

## Note
- Chiave Gemini in .env (VITE_GEMINI_API_KEY)
- Rate limiting: minimo 500ms tra call per non saturare
- Mostra SEMPRE il JSON di risposta LLM nel log (è didattico per il pubblico)