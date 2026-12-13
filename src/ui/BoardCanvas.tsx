import { Background, Controls, Handle, Position, ReactFlow, type Connection, type NodeProps } from "@xyflow/react";
import { type Board, type Port, ports } from "../domain/board";
import { type Trace } from "../domain/routing";
import { flowEdges, flowNodes, type GearNode } from "../adapters/flow";
import { gearIcon } from "./icons";
import "@xyflow/react/dist/style.css";

const position: Record<Port, Position> = { IN: Position.Left, OUT: Position.Right, SEND: Position.Bottom, RETURN: Position.Bottom };
function Equipment({ data, selected }: NodeProps<GearNode>) {
  const { gear, active } = data;
  const Icon = gearIcon[gear.kind];
  const { inputs, outputs } = ports(gear.kind);
  const handles = [...inputs, ...outputs];
  return <div className={["device", "device-" + gear.kind, selected ? "selected" : "", active ? "active" : ""].join(" ")}>
    {gear.kind === "amp" ? <>
      <div className="amp-name">{gear.name}</div>
      <div className="amp-inner"><Icon size={28} aria-hidden /><b>{gear.loop ? "Pré + potência" : "Pré e potência"}</b></div>
      <div className="amp-switch">{gear.loop ? "Loop serial ligado" : "Loop desligado"}</div>
    </> : <>
      {gear.kind === "drive" || gear.kind === "delay" || gear.kind === "reverb" ?
        <div className="knobs" aria-hidden><i /><i /><i /></div> : <Icon aria-hidden size={30} />}
      <strong>{gear.name}</strong>
      <span className="device-kind">{gear.kind === "cab" ? "Saída" : gear.kind === "guitar" ? "Fonte" : "Pedal"}</span>
    </>}
    {handles.map((p) => <div key={p}>
      <span aria-hidden className={"port-tag tag-" + p.toLowerCase()}>{p}</span>
      <Handle id={p} type={inputs.includes(p) ? "target" : "source"} position={position[p]}
        aria-label={gear.name + " " + p} className={"jack jack-" + p.toLowerCase()} />
    </div>)}
  </div>;
}
const nodeTypes = { gear: Equipment };

type Props = {
  board: Board; trace: Trace; selected: string; selectedCable: string; activeIndex: number;
  onGear: (id: string) => void; onCable: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void; onConnect: (connection: Connection) => void;
};

export function BoardCanvas({ board, trace, selected, selectedCable, activeIndex, onGear, onCable, onMove, onConnect }: Props) {
  const step = trace.steps[activeIndex];
  return <section className="paper" aria-label="Diagrama da bancada">
    <ReactFlow
      nodes={flowNodes(board, selected, step?.node ?? "")}
      edges={flowEdges(board, trace, activeIndex >= 0, step?.cable, selectedCable)}
      nodeTypes={nodeTypes} onNodeClick={(_, node) => onGear(node.id)}
      onEdgeClick={(_, edge) => onCable(edge.id)}
      onPaneClick={() => onGear("")}
      onNodesChange={(changes) => {
        for (const change of changes) {
          if (change.type === "position" && change.position) onMove(change.id, change.position.x, change.position.y);
          if (change.type === "select" && change.selected) onGear(change.id);
        }
      }}
      onConnect={onConnect} deleteKeyCode={null}
      fitView fitViewOptions={{ padding: 0.13, minZoom: 0.2, maxZoom: 1.25 }}
      minZoom={0.2} maxZoom={2.2} nodesConnectable
      proOptions={{ hideAttribution: true }}
      ariaLabelConfig={{
        "node.a11yDescription.default": "Pressione Enter para selecionar um equipamento. Use as setas para mover.",
        "edge.a11yDescription.default": "Pressione Enter para selecionar um cabo.",
        "controls.ariaLabel": "Controles da bancada", "controls.zoomIn.ariaLabel": "Aproximar",
        "controls.zoomOut.ariaLabel": "Afastar", "controls.fitView.ariaLabel": "Enquadrar bancada",
      }}
    ><Background gap={21} size={1.05} color="#70968a" /><Controls showInteractive={false} position="top-right" /></ReactFlow>
    {!board.gear.length && <div className="blank-canvas"><strong>A bancada está vazia</strong><p>Comece adicionando uma guitarra.</p></div>}
  </section>;
}
