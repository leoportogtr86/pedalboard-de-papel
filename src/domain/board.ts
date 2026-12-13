export const names = {
  guitar: "Guitarra", tuner: "Afinador", comp: "Compressor", drive: "Drive",
  mod: "Modulação", delay: "Delay", reverb: "Reverb", amp: "Amp", cab: "Caixa",
} as const;
export type Kind = keyof typeof names;
export type Port = "IN" | "OUT" | "SEND" | "RETURN";
export type Endpoint = { node: string; port: Port };
export type Gear = { id: string; kind: Kind; name: string; x: number; y: number; loop: boolean };
export type Cable = { id: string; from: Endpoint; to: Endpoint };
export type Board = { version: 1; gear: Gear[]; cables: Cable[] };
export const LIMIT = 30;
export const emptyBoard = (): Board => ({ version: 1, gear: [], cables: [] });

export function ports(kind: Kind): { inputs: Port[]; outputs: Port[] } {
  if (kind === "amp") return { inputs: ["IN", "RETURN"], outputs: ["OUT", "SEND"] };
  return { inputs: kind === "guitar" ? [] : ["IN"], outputs: kind === "cab" ? [] : ["OUT"] };
}
export const portKey = ({ node, port }: Endpoint) => node + ":" + port;
export const samePort = (a: Endpoint, b: Endpoint) => portKey(a) === portKey(b);

export function describePort(board: Board, end: Endpoint) {
  return (board.gear.find((g) => g.id === end.node)?.name ?? "?") + " · " + end.port;
}
