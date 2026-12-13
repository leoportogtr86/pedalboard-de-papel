import { useState } from "react";
import { Link2, Plus, Trash2 } from "lucide-react";
import { type Board, type Endpoint, type Kind, LIMIT, describePort, names, portKey, ports } from "../domain/board";

type Props = {
  board: Board; selected: string; selectedCable: string; onAdd: (kind: Kind) => void;
  onConnect: (from: Endpoint, to: Endpoint) => void; onPickGear: (id: string) => void;
  onPickCable: (id: string) => void; onRename: (id: string, name: string) => void;
  onToggleLoop: (id: string) => void; onDeleteGear: (id: string) => void; onDeleteCable: (id: string) => void;
};
export function EditPanel(p: Props) {
  const [kind, setKind] = useState<Kind>("guitar");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const selected = p.board.gear.find((g) => g.id === p.selected);
  const single = p.board.gear.some((g) => g.kind === "guitar");
  const addKind = kind === "guitar" && single ? "drive" : kind;
  const out = p.board.gear.flatMap((g) => ports(g.kind).outputs.map((port) => ({ node: g.id, port })));
  const into = p.board.gear.flatMap((g) => ports(g.kind).inputs.map((port) => ({ node: g.id, port })));
  const fromPort = out.find((port) => portKey(port) === from);
  const toPort = into.find((port) => portKey(port) === to);
  const opts = (choices: Endpoint[]) => choices.map((port) => <option key={portKey(port)} value={portKey(port)}>{describePort(p.board, port)}</option>);
  return <section className="edit-panel" aria-label="Editar a bancada">
    <div className="edit-tools">
      <form onSubmit={(event) => { event.preventDefault(); p.onAdd(addKind); }}>
        <label>Equipamento<select value={addKind} onChange={(event) => setKind(event.target.value as Kind)}>
          {Object.entries(names).map(([key, name]) => <option key={key} value={key} disabled={key === "guitar" && single}>{name}</option>)}
        </select></label>
        <button className="primary" disabled={p.board.gear.length >= LIMIT}><Plus size={17} aria-hidden /> Adicionar</button>
      </form>
      <form onSubmit={(event) => { event.preventDefault(); if (fromPort && toPort) p.onConnect(fromPort, toPort); }}>
        <label>Origem (saída)<select value={fromPort ? from : ""} onChange={(event) => setFrom(event.target.value)}>
          <option value="">Selecione a saída</option>{opts(out)}
        </select></label>
        <label>Destino (entrada)<select value={toPort ? to : ""} onChange={(event) => setTo(event.target.value)}>
          <option value="">Selecione a entrada</option>{opts(into)}
        </select></label>
        <button disabled={!fromPort || !toPort}><Link2 size={17} aria-hidden /> Conectar</button>
      </form>
    </div>
    <div className="inspector">
      <label>Editar equipamento<select value={p.selected} onChange={(event) => p.onPickGear(event.target.value)}>
        <option value="">Selecione um cartão</option>{p.board.gear.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select></label>
      {selected && <>
        <label>Novo nome<input key={selected.id + selected.name} defaultValue={selected.name} maxLength={36}
          onBlur={(event) => p.onRename(selected.id, event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} /></label>
        {selected.kind === "amp" && <label className="checkbox"><input type="checkbox" checked={selected.loop} onChange={() => p.onToggleLoop(selected.id)} /> Loop serial</label>}
        <button type="button" className="quiet-danger" onClick={() => p.onDeleteGear(selected.id)}><Trash2 size={15} aria-hidden /> Remover equipamento</button>
      </>}
      <label>Editar cabo<select value={p.selectedCable} onChange={(event) => p.onPickCable(event.target.value)}>
        <option value="">Selecione um cabo</option>{p.board.cables.map((c) => <option key={c.id} value={c.id}>{describePort(p.board, c.from)} → {describePort(p.board, c.to)}</option>)}
      </select></label>
      {p.selectedCable && <button type="button" className="quiet-danger" onClick={() => p.onDeleteCable(p.selectedCable)}><Trash2 size={15} aria-hidden /> Remover cabo</button>}
    </div>
  </section>;
}
