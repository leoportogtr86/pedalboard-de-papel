import { MarkerType, type Edge, type Node } from "@xyflow/react";
import type { Board, Gear } from "../domain/board";
import type { Trace } from "../domain/routing";

export type GearNode = Node<{ gear: Gear; active: boolean }, "gear">;
export function flowNodes(board: Board, selected: string, active: string): GearNode[] {
  return board.gear.map((gear) => ({
    id: gear.id, position: { x: gear.x, y: gear.y }, type: "gear",
    data: { gear, active: active === gear.id }, selected: gear.id === selected,
    ariaLabel: gear.name,
  }));
}
export function flowEdges(board: Board, trace: Trace, following: boolean, activeCable?: string, selected?: string): Edge[] {
  return board.cables.map((cable) => {
    const active = activeCable === cable.id;
    const visible = !following || trace.cables.includes(cable.id);
    const color = active ? "#148066" : visible ? "#276456" : "#9aaba3";
    return {
      id: cable.id, source: cable.from.node, sourceHandle: cable.from.port,
      target: cable.to.node, targetHandle: cable.to.port,
      type: "smoothstep", selected: selected === cable.id,
      ariaLabel: "Cabo de " + cable.from.port + " para " + cable.to.port,
      markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15, color },
      style: { stroke: color, strokeWidth: active || selected === cable.id ? 4 : 2.4 },
      pathOptions: { borderRadius: 14, offset: 23 },
    };
  });
}
