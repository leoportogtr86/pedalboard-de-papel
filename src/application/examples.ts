import { type Board, type Gear, type Cable, type Port, type Kind, names, emptyBoard } from "../domain/board";

export const makeGear = (kind: Kind, id: string, x: number, y: number, loop = false): Gear =>
  ({ id, kind, name: names[kind], x, y, loop });

function cable(id: string, node: string, port: Port, to: string, input: Port): Cable {
  return { id, from: { node, port }, to: { node: to, port: input } };
}
export type Example = "loop" | "front" | "blank";
export function example(name: Example): Board {
  if (name === "blank") return emptyBoard();
  const loop = name === "loop";
  const gear = [
    makeGear("guitar", "guitar", 0, 26), makeGear("drive", "drive", 194, 26),
    makeGear("amp", "amp", 408, 26, loop), makeGear("cab", "cab", 641, 26),
  ];
  const cables = [
    cable("g-drive", "guitar", "OUT", "drive", "IN"),
    cable("drive-amp", "drive", "OUT", "amp", "IN"),
    cable("amp-cab", "amp", "OUT", "cab", "IN"),
  ];
  if (loop) {
    gear.push(makeGear("delay", "delay", 264, 220), makeGear("reverb", "reverb", 502, 220));
    cables.push(cable("send-delay", "amp", "SEND", "delay", "IN"),
      cable("delay-reverb", "delay", "OUT", "reverb", "IN"),
      cable("reverb-return", "reverb", "OUT", "amp", "RETURN"));
  }
  return { version: 1, gear, cables };
}
