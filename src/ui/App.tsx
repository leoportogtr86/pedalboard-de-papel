import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Play, Upload } from "lucide-react";
import { type Board, type Endpoint, type Kind, type Port, LIMIT } from "../domain/board";
import { cableError, hasCycle, traceSignal } from "../domain/routing";
import { example, makeGear, type Example } from "../application/examples";
import { decodeBoard, downloadBoard, MAX_BYTES } from "../adapters/board-file";
import { BoardCanvas } from "./BoardCanvas";
import { EditPanel } from "./EditPanel";
import { RoutePanel } from "./RoutePanel";

const examples: Array<[Example, string]> = [["front", "Entrada do amp"], ["loop", "Loop serial"], ["blank", "Bancada vazia"]];
const routesReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function App() {
  const [board, setBoard] = useState<Board>(() => example("loop"));
  const [preset, setPreset] = useState<Example | null>("loop");
  const [canvasKey, setCanvasKey] = useState(0);
  const [gear, setGear] = useState("");
  const [cable, setCable] = useState("");
  const [notice, setNotice] = useState("");
  const [active, setActive] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const trace = useMemo(() => traceSignal(board), [board]);

  useEffect(() => {
    if (!playing || active >= trace.steps.length - 1) return;
    const timer = window.setTimeout(() => setActive(active + 1), 520);
    return () => window.clearTimeout(timer);
  }, [playing, active, trace.steps.length]);

  function stop() { setPlaying(false); setActive(-1); }
  function pickGear(id: string) { setGear(id); setCable(""); }
  function pickCable(id: string) { setCable(id); setGear(""); }
  function update(next: Board) { stop(); setBoard(next); setPreset(null); setNotice(""); }
  function replace(next: Board, label: Example | null) {
    if (preset === null && !window.confirm("Substituir a montagem atual? Exporte o JSON antes se quiser guardar as alterações.")) return;
    update(next); setPreset(label); setGear(""); setCable(""); setCanvasKey((key) => key + 1);
  }
  function add(kind: Kind) {
    if (board.gear.length >= LIMIT || (kind === "guitar" && board.gear.some((g) => g.kind === "guitar"))) return;
    const n = board.gear.length;
    const item = makeGear(kind, crypto.randomUUID(), (n % 4) * 192, 26 + Math.floor(n / 4) * 174);
    while (board.gear.some((g) => Math.abs(g.x - item.x) < 100 && Math.abs(g.y - item.y) < 80)) item.y += 145;
    update({ ...board, gear: [...board.gear, item] });
    pickGear(item.id); setCanvasKey((key) => key + 1);
  }
  function connect(from: Endpoint, to: Endpoint) {
    const error = cableError(board, from, to);
    if (error) { setNotice(error); return; }
    update({ ...board, cables: [...board.cables, { id: crypto.randomUUID(), from, to }] });
  }
  function move(id: string, x: number, y: number) {
    setBoard((previous) => ({ ...previous, gear: previous.gear.map((g) => g.id === id ? { ...g, x, y } : g) }));
    setPreset(null);
  }
  function rename(id: string, name: string) {
    const trimmed = name.trim();
    if (trimmed && board.gear.some((g) => g.id === id && g.name !== trimmed)) {
      update({ ...board, gear: board.gear.map((g) => g.id === id ? { ...g, name: trimmed } : g) });
    }
  }
  function toggleLoop(id: string) {
    const next = { ...board, gear: board.gear.map((g) => g.id === id ? { ...g, loop: !g.loop } : g) };
    if (hasCycle(next)) { setNotice("Essa troca fecharia um ciclo. Desconecte o cabo que retorna ao início antes de trocar o modo."); return; }
    update(next);
  }
  function dropGear(id: string) {
    update({ ...board, gear: board.gear.filter((g) => g.id !== id),
      cables: board.cables.filter((c) => c.from.node !== id && c.to.node !== id) });
    setGear("");
  }
  function dropCable(id: string) {
    update({ ...board, cables: board.cables.filter((c) => c.id !== id) });
    setCable("");
  }
  async function readFile(input: File) {
    try {
      if (input.size > MAX_BYTES) throw new Error("Arquivo grande demais. Limite: 160 KB.");
      replace(decodeBoard(await input.text()), null);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Não foi possível abrir o arquivo."); }
  }
  return <main className="app">
    <header className="app-header">
      <div className="brand"><h1>Pedalboard de Papel</h1><p>Monte os cabos. Entenda o caminho do sinal.</p></div>
      <div className="file-actions">
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Arquivo da bancada" onChange={(event) => {
          const input = event.currentTarget.files?.[0]; event.currentTarget.value = "";
          if (input) void readFile(input);
        }} />
        <button type="button" onClick={() => file.current?.click()}><Download size={18} aria-hidden /> Importar</button>
        <button type="button" onClick={() => downloadBoard(board)}><Upload size={18} aria-hidden /> Exportar</button>
      </div>
    </header>
    <section className="toolbar" aria-label="Exemplos e percurso">
      <div className="presets"><span>Exemplo:</span><div className="preset-options">
        {examples.map(([key, label]) => <button type="button" key={key} aria-pressed={preset === key} onClick={() => replace(example(key), key)}>{label}</button>)}
      </div></div>
      <button type="button" className="primary follow" disabled={!trace.steps.length} onClick={() => {
        setActive(routesReduced() ? trace.steps.length - 1 : 0); setPlaying(!routesReduced());
      }}><Play size={18} aria-hidden /> Seguir sinal</button>
    </section>
    {notice && <p className="notice" role="alert">{notice}</p>}
    <div className="workspace">
      <BoardCanvas key={canvasKey} board={board} trace={trace} selected={gear} selectedCable={cable} activeIndex={active}
        onGear={pickGear} onCable={pickCable} onMove={move}
        onConnect={(c) => {
          if (c.source && c.target && c.sourceHandle && c.targetHandle)
            connect({ node: c.source, port: c.sourceHandle as Port }, { node: c.target, port: c.targetHandle as Port });
        }} />
      <RoutePanel board={board} trace={trace} active={active} onStep={(i) => { setPlaying(false); setActive(i); }} />
    </div>
    <EditPanel board={board} selected={gear} selectedCable={cable} onAdd={add} onConnect={connect}
      onPickGear={pickGear} onPickCable={pickCable} onRename={rename} onToggleLoop={toggleLoop} onDeleteGear={dropGear} onDeleteCable={dropCable} />
    <footer>Diagrama didático, sem áudio. A bancada só é guardada quando você exporta o JSON.</footer>
  </main>;
}
