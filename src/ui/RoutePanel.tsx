import { ArrowDown, AudioLines, CircleAlert, CircleCheck, Cable } from "lucide-react";
import type { Board } from "../domain/board";
import type { Trace } from "../domain/routing";
import { gearIcon } from "./icons";

export function RoutePanel({ board, trace, active, onStep }: { board: Board; trace: Trace; active: number; onStep: (n: number) => void }) {
  const StatusIcon = trace.status === "ready" ? CircleCheck : trace.status === "broken" ? CircleAlert : Cable;
  const status = trace.status === "ready" ? "Rota completa" : trace.status === "broken" ? "Rota interrompida" : "Sem rota";
  return <aside className="route-panel" aria-labelledby="route-title">
    <h2 id="route-title">Rota do sinal</h2>
    {trace.steps.length > 0 && <ol className="route-steps">
      {trace.steps.map((step, i) => {
        const gear = board.gear.find((g) => g.id === step.node);
        const Icon = gear ? gearIcon[gear.kind] : AudioLines;
        return <li key={i}><button type="button" onClick={() => onStep(i)} aria-current={i === active ? "step" : undefined}>
          <span className="step-number">{i + 1}</span>
          <span className={"step-icon tone-" + gear?.kind}><Icon size={17} aria-hidden /></span>
          <span>{step.label}</span>
        </button>{i < trace.steps.length - 1 && <ArrowDown className="step-arrow" size={15} aria-hidden />}</li>;
      })}
    </ol>}
    <div className={"route-status " + trace.status} role="status">
      <StatusIcon size={21} aria-hidden /><div><strong>{status}</strong><p>{trace.message}</p></div>
    </div>
  </aside>;
}
