import { useEffect, useState } from "react";
import { useMission } from "../store/missionStore";
import { SPECIALISTS_META } from "../agents/specialistsMeta";
import { StarrySkyBackdrop } from "./StarrySkyBackdrop";

const SPECIALISTS = SPECIALISTS_META;

export function SpecialistsPopover(): JSX.Element {
  const [open, setOpen] = useState(false);
  const target = useMission((s) => s.currentTarget);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Come funziona Agent City"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-display text-base font-bold italic transition shadow ${
          open
            ? "bg-gold text-ink border-gold-bright"
            : "bg-paper text-cream border-gold/50 hover:bg-paper-raised hover:border-gold"
        }`}
        style={{ fontVariationSettings: '"opsz" 96' }}
        title="Come funziona Agent City"
      >
        i
      </button>

      {open && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 bg-ink-deep/90 backdrop-blur-md flex items-center justify-center p-6 animate-fade-up"
          style={{ overscrollBehavior: "contain" }}
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-dialog-title"
            className="border border-gold/40 rounded-2xl shadow-glass max-w-3xl w-full max-h-[88vh] flex flex-col relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            style={{ overscrollBehavior: "contain", background: "#06090a" }}
          >
            {/* ─── starry sky background — fills the dialog ─── */}
            <StarrySkyBackdrop />

            {/* top accent line */}
            <div
              aria-hidden="true"
              className="h-[3px] relative z-10 bg-gradient-to-r from-gold via-gold-bright to-sage"
            />
            {/* decorative corner ornaments — piccoli, ai veri angoli */}
            <div
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-gold/60 rounded-tr-md pointer-events-none z-20"
            />
            <div
              aria-hidden="true"
              className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-gold/60 rounded-bl-md pointer-events-none z-20"
            />

            <header className="px-8 pt-7 pb-5 border-b border-paper-edge/40 flex items-start justify-between gap-4 relative z-10">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-mono text-[9px] uppercase tracking-wider3 text-gold-bright font-bold">
                    ℹ guida rapida
                  </span>
                </div>
                <h2
                  id="about-dialog-title"
                  className="font-display text-3xl font-light text-cream leading-tight"
                  style={{ fontVariationSettings: '"opsz" 144, "SOFT" 100' }}
                >
                  Come funziona{" "}
                  <em className="italic font-normal text-gold-bright">
                    Agent City
                  </em>
                </h2>
                <p
                  className="font-display italic text-cream-dim text-[13px] mt-2 leading-snug"
                  style={{ fontVariationSettings: '"opsz" 36' }}
                >
                  un Orchestrator · dieci specialisti · un report finale
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Chiudi guida"
                className="font-mono text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full bg-ink-deep/70 border border-paper-edge text-cream-dim hover:text-cream shrink-0 backdrop-blur-sm"
              >
                <span aria-hidden="true">✕</span> chiudi
              </button>
            </header>

            <div className="overflow-y-auto log-scroll px-8 py-6 space-y-6 text-cream-dim text-[13.5px] leading-relaxed relative z-10">
              <Section title="Che cos'è">
                <p>
                  Un <strong className="text-cream font-semibold">Orchestrator</strong> AI guidato
                  da Gemini si muove in una città notturna e consulta uno alla volta dieci
                  specialisti — ciascuno con un proprio ruolo, sede e tool — per raggiungere un
                  obiettivo che gli dai tu. Tutti i ragionamenti, le decisioni e i risultati sono
                  visibili in tempo reale sulla mappa e nel log laterale.
                </p>
                <p className="mt-2">
                  Alla fine, un <strong className="text-cream font-semibold">Editor-in-Chief</strong>{" "}
                  legge l'intero diario di lavoro e compone un report editoriale strutturato:
                  executive summary, contributi specialista per specialista e il vero deliverable
                  finale.
                </p>
              </Section>

              <Section title="Il loop dell'Orchestrator">
                <ol className="list-decimal list-outside pl-5 space-y-1.5 marker:text-gold/70 marker:font-mono">
                  <li>
                    Ricevi un obiettivo dall'utente (testo libero o preset).
                  </li>
                  <li>
                    L'Orchestrator chiama Gemini con uno schema JSON strutturato e decide la
                    prossima mossa: <code className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-ink-deep border border-paper-edge text-gold-bright">GO_TO</code>{" "}
                    /{" "}
                    <code className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-ink-deep border border-paper-edge text-gold-bright">RETURN_HOME</code>{" "}
                    /{" "}
                    <code className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-ink-deep border border-paper-edge text-gold-bright">FINISH</code>.
                  </li>
                  <li>
                    Cammina nella città fino alla sede dello specialista scelto.
                  </li>
                  <li>
                    Consulta lo specialista: nuova call Gemini con system prompt e tool specifici
                    del ruolo.
                  </li>
                  <li>
                    Riceve la risposta, integra nel ragionamento, decide la mossa successiva.
                  </li>
                  <li>
                    Quando ha abbastanza materiale dichiara <code className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-ink-deep border border-paper-edge text-gold-bright">FINISH</code>,
                    torna a Casa e l'Editor-in-Chief compone il report finale.
                  </li>
                </ol>
                <p className="mt-3 text-[12.5px] text-cream-deep">
                  <strong className="text-cream-dim font-semibold">Limite</strong>: massimo 14 passi
                  per missione, di norma ne servono 5-8. L'Orchestrator è incoraggiato a variare gli
                  specialisti per coprire prospettive diverse.
                </p>
              </Section>

              <Section title="I dieci specialisti">
                <div className="overflow-x-auto border border-paper-edge/60 rounded-lg bg-ink-deep/50 backdrop-blur-sm">
                  <table className="w-full text-[12px] font-mono">
                    <thead>
                      <tr className="border-b border-paper-edge/60 bg-ink-deep/40">
                        <th className="text-left px-3 py-2 font-semibold uppercase tracking-wider text-[10px] text-cream-deep">
                          Ruolo
                        </th>
                        <th className="text-left px-3 py-2 font-semibold uppercase tracking-wider text-[10px] text-cream-deep">
                          Sede
                        </th>
                        <th className="text-left px-3 py-2 font-semibold uppercase tracking-wider text-[10px] text-cream-deep">
                          Tool
                        </th>
                        <th className="text-left px-3 py-2 font-semibold uppercase tracking-wider text-[10px] text-cream-deep">
                          Cosa fa
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {SPECIALISTS.map((s) => {
                        const active = target === s.role;
                        return (
                          <tr
                            key={s.role}
                            className={`border-b border-paper-edge/30 last:border-b-0 ${
                              active ? "bg-gold/10" : "hover:bg-ink-deep/30"
                            }`}
                          >
                            <td className="px-3 py-2.5 align-top whitespace-nowrap">
                              <span
                                className={`text-[11px] uppercase tracking-wider font-bold ${
                                  active ? "text-gold-bright" : "text-cream"
                                }`}
                              >
                                {s.label}
                              </span>
                              {active && (
                                <span
                                  aria-hidden="true"
                                  className="ml-1.5 text-[10px] text-gold-bright animate-pulse-soft"
                                >
                                  ●
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 align-top whitespace-nowrap text-cream-dim">
                              <span aria-hidden="true" className="mr-1">
                                {s.emoji}
                              </span>
                              {s.building}
                            </td>
                            <td className="px-3 py-2.5 align-top whitespace-nowrap">
                              {s.tool === "—" ? (
                                <span className="text-cream-deep">—</span>
                              ) : (
                                <code className="text-[11px] px-1.5 py-0.5 rounded bg-ink-deep border border-paper-edge text-gold-bright">
                                  {s.tool}
                                </code>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-cream-dim leading-snug">
                              {s.blurb}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-[12.5px] text-cream-deep italic">
                  Solo Researcher e Coder usano tool reali (web search e sandbox JS); gli altri
                  rispondono con la sola potenza del system prompt specifico per il ruolo.
                </p>
              </Section>

              <Section title="I tool reali">
                <dl className="space-y-2">
                  <ToolItem name="google_search">
                    Grounding di Gemini sulla ricerca web. Il Researcher può citare fatti
                    aggiornati con riferimento alla fonte.
                  </ToolItem>
                  <ToolItem name="js_sandbox">
                    Esecuzione di JavaScript puro in un Web Worker isolato (no DOM, no rete) con
                    timeout. Il Coder propone uno snippet, lo esegue, e ne sintetizza il risultato.
                  </ToolItem>
                </dl>
              </Section>

              <Section title="Controlli rapidi">
                <ul className="space-y-1.5 list-disc list-outside pl-5 marker:text-gold/60">
                  <li>
                    <strong className="text-cream font-semibold">Obiettivo</strong>: scrivi il tuo
                    o scegli un preset. L'Orchestrator parte dopo «Avvia».
                  </li>
                  <li>
                    <strong className="text-cream font-semibold">Velocità</strong>: 0.25× / 0.5× /
                    1× / 2× / 4×. Scala la durata di camminata e attese; non rallenta le call LLM.
                  </li>
                  <li>
                    <strong className="text-cream font-semibold">Pausa / Reset</strong>: la pausa
                    sospende dopo il prossimo step atomico; reset azzera log, passo e progresso.
                  </li>
                  <li>
                    <strong className="text-cream font-semibold">Salva</strong>: archivia
                    l'obiettivo corrente in localStorage per riusarlo in demo.
                  </li>
                  <li>
                    <strong className="text-cream font-semibold">Espandi log</strong>: ingrandisce
                    il pannello cronologia a tutto schermo (Esc per chiudere).
                  </li>
                </ul>
              </Section>

              <Section title="Cosa vedere nel log">
                <ul className="space-y-1.5 list-disc list-outside pl-5 marker:text-gold/60">
                  <li>
                    <strong className="text-cream font-semibold">thought</strong>: il ragionamento
                    interno dell'Orchestrator passo dopo passo.
                  </li>
                  <li>
                    <strong className="text-cream font-semibold">decision</strong>: la mossa
                    decisa, con il JSON Gemini espandibile (didattico per il pubblico).
                  </li>
                  <li>
                    <strong className="text-cream font-semibold">specialist</strong>: la risposta
                    completa dello specialista consultato.
                  </li>
                  <li>
                    <strong className="text-cream font-semibold">tool_call / tool_result</strong>:
                    codice eseguito, risultati, log della sandbox.
                  </li>
                </ul>
              </Section>
            </div>

            <footer className="px-8 py-3 border-t border-paper-edge/40 flex items-center justify-between relative z-10">
              <span className="font-mono text-[10px] text-cream-deep">
                <kbd className="px-1.5 py-0.5 rounded bg-ink-deep/70 border border-paper-edge text-cream-dim backdrop-blur-sm">
                  esc
                </kbd>{" "}
                per chiudere
              </span>
              <span className="font-mono text-[10px] text-cream-deep italic">
                Agent City · demo multi-agente
              </span>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <section>
      <h3 className="font-mono text-[10px] uppercase tracking-wider3 text-gold-bright font-bold mb-2.5">
        {title}
      </h3>
      <div className="text-cream-dim">{children}</div>
    </section>
  );
}

function ToolItem({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <div className="flex items-start gap-3">
      <dt className="shrink-0">
        <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-ink-deep border border-paper-edge text-gold-bright">
          {name}
        </code>
      </dt>
      <dd className="text-cream-dim leading-snug">{children}</dd>
    </div>
  );
}
