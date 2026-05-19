import type { SpecialistRole } from "./types";

export interface SpecialistMeta {
  role: SpecialistRole;
  label: string;
  emoji: string;
  /** Nome italiano della sede (es. "Biblioteca") */
  building: string;
  /** Frase breve sul ruolo (1 riga) */
  blurb: string;
  /** Identifier del tool reale usato, oppure "—" */
  tool: string;
  /** Descrizione lunga (2-4 frasi), mostrata nelle card */
  description: string;
}

export const SPECIALISTS_META: SpecialistMeta[] = [
  {
    role: "RESEARCHER",
    label: "Researcher",
    emoji: "🏛️",
    building: "Biblioteca",
    blurb: "cerca informazioni aggiornate sul web",
    tool: "google_search",
    description:
      "Quando l'Orchestrator ha bisogno di fatti aggiornati o numeri reali, va in Biblioteca. Il Researcher usa il grounding di Google Search di Gemini per estrarre 3-5 evidenze rilevanti, citando la fonte quando disponibile. È l'unico specialista che vede davvero il web.",
  },
  {
    role: "WRITER",
    label: "Writer",
    emoji: "✍️",
    building: "Studio",
    blurb: "trasforma materiali in testi chiari (annunci, sommari, paragrafi)",
    tool: "—",
    description:
      "Lo Studio è il posto in cui i materiali grezzi diventano testo finito: un annuncio, uno slogan, un paragrafo narrativo, un sommario di chiusura. Il Writer mantiene il tono coerente con la richiesta e restituisce il testo già pronto, senza meta-commento.",
  },
  {
    role: "CODER",
    label: "Coder",
    emoji: "🔬",
    building: "Laboratorio",
    blurb: "scrive ed esegue codice JS in sandbox",
    tool: "js_sandbox",
    description:
      "Il Laboratorio è dove la matematica diventa codice eseguibile. Il Coder produce uno snippet JavaScript runnable, lo lancia in un Web Worker isolato (no DOM, no rete), poi sintetizza il risultato per l'Orchestrator. Ottimo per calcoli, statistiche, simulazioni Monte Carlo, parsing strutturato.",
  },
  {
    role: "CRITIC",
    label: "Critic",
    emoji: "⚖️",
    building: "Tribunale",
    blurb: "valuta proposte, identifica rischi e fa fact-checking",
    tool: "—",
    description:
      "Nel Tribunale ogni proposta viene smontata e rimontata. Il Critic identifica punti deboli logici, rischi operativi e reputazionali, claim da verificare e propone 2-3 miglioramenti concreti. Diretto ma costruttivo.",
  },
  {
    role: "ANALYST",
    label: "Analyst",
    emoji: "📊",
    building: "Osservatorio",
    blurb: "calcoli, stime numeriche, KPI e ordini di grandezza",
    tool: "—",
    description:
      "Dall'Osservatorio si guarda il problema con un approccio quantitativo: ipotesi esplicite, stime di ordine di grandezza, KPI, distribuzioni. Quando servono calcoli precisi delega volentieri al Coder, ma il framing numerico parte da qui.",
  },
  {
    role: "DESIGNER",
    label: "Designer",
    emoji: "🎨",
    building: "Atelier",
    blurb: "direzione visiva, palette, mood, riferimenti stilistici",
    tool: "—",
    description:
      "L'Atelier produce la direzione creativa visiva: mood, palette con codici esadecimali, tipografia consigliata, riferimenti stilistici, descrizione di una key visual. Output strutturato in sezioni brevi e attivabili.",
  },
  {
    role: "STRATEGIST",
    label: "Strategist",
    emoji: "♟️",
    building: "Cittadella",
    blurb: "posizionamento, scenari, mosse prioritarie e vantaggio competitivo",
    tool: "—",
    description:
      "La Cittadella è alta sulla città: lo Strategist ragiona su posizionamento, vantaggio competitivo, scelte make-vs-buy, scenari best/expected/worst e le 3 mosse prioritarie. Ogni intervento finisce con il principale rischio strategico.",
  },
  {
    role: "ECONOMIST",
    label: "Economist",
    emoji: "💹",
    building: "Borsa",
    blurb: "mercato, pricing, business model, unit economics e ROI",
    tool: "—",
    description:
      "Alla Borsa l'Economist ragiona in soldi: TAM/SAM stimate, modelli di business, pricing, unit economics, segmenti di clientela, ROI atteso. Mostra sempre le ipotesi accanto ai numeri e si appoggia al Coder per i calcoli puntuali.",
  },
  {
    role: "ENGINEER",
    label: "Engineer",
    emoji: "🛠️",
    building: "Officina",
    blurb: "architettura tecnica, fattibilità, stima sforzo e rischi tech",
    tool: "—",
    description:
      "L'Officina valuta se la cosa si può davvero fare. L'Engineer disegna l'architettura ad alto livello, individua dipendenze e requisiti non-funzionali (scalabilità, sicurezza, costi infra), stima lo sforzo in S/M/L e segnala i rischi tecnici principali.",
  },
  {
    role: "LEGAL",
    label: "Legal",
    emoji: "📜",
    building: "Notaio",
    blurb: "compliance, GDPR, AI Act, IP e rischi contrattuali",
    tool: "—",
    description:
      "Il Notaio è il posto in cui i vincoli normativi diventano espliciti: privacy/GDPR, AI Act, IP/marchi, condizioni d'uso, contrattualistica con fornitori, compliance settoriale. Restituisce 3-5 punti di attenzione, un livello di rischio e le prossime azioni consigliate.",
  },
];

export const SPECIALIST_META_BY_ROLE: Record<SpecialistRole, SpecialistMeta> =
  Object.fromEntries(SPECIALISTS_META.map((s) => [s.role, s])) as Record<
    SpecialistRole,
    SpecialistMeta
  >;

export interface HomeMeta {
  role: "HOME";
  label: string;
  emoji: string;
  building: string;
  description: string;
}

export const HOME_META: HomeMeta = {
  role: "HOME",
  label: "Casa dell'Orchestrator",
  emoji: "🏠",
  building: "Casa",
  description:
    "Il punto di partenza e di arrivo. L'Orchestrator nasce qui, esce per consultare gli specialisti e qui torna al FINISH. Mentre cammina verso casa, l'Editor-in-Chief compone il report finale.",
};
