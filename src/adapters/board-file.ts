import { type Board, type Cable, type Endpoint, type Gear, type Kind, type Port, LIMIT, names } from "../domain/board";
import { cableError } from "../domain/routing";

export const MAX_BYTES = 160_000;
const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const id = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9_-]{1,80}$/i.test(x);
const coordinate = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= 100_000;
const port = (x: unknown): x is Port => x === "IN" || x === "OUT" || x === "SEND" || x === "RETURN";

function gear(x: unknown): Gear {
  if (!record(x) || !id(x.id) || typeof x.kind !== "string" || !Object.hasOwn(names, x.kind) ||
      typeof x.name !== "string" || !x.name.trim() || x.name.length > 36 ||
      !coordinate(x.x) || !coordinate(x.y) || typeof x.loop !== "boolean") {
    throw new Error("Equipamento inválido no arquivo.");
  }
  return { id: x.id, kind: x.kind as Kind, name: x.name.trim(), x: x.x, y: x.y, loop: x.loop };
}
function endpoint(x: unknown): Endpoint {
  if (!record(x) || !id(x.node) || !port(x.port)) throw new Error("Porta inválida no arquivo.");
  return { node: x.node, port: x.port };
}

export function decodeBoard(raw: string): Board {
  if (raw.length > MAX_BYTES) throw new Error("Arquivo grande demais.");
  let data: unknown;
  try { data = JSON.parse(raw); } catch { throw new Error("JSON inválido. Escolha um arquivo exportado pela bancada."); }
  if (!record(data) || data.version !== 1 || !Array.isArray(data.gear) || !Array.isArray(data.cables) ||
      data.gear.length > LIMIT || data.cables.length > 2 * LIMIT) throw new Error("Formato de bancada não reconhecido.");
  const items = data.gear.map(gear);
  if (new Set(items.map((g) => g.id)).size !== items.length ||
      items.filter((g) => g.kind === "guitar").length > 1) throw new Error("Equipamentos duplicados ou mais de uma guitarra.");
  const board: Board = { version: 1, gear: items, cables: [] };
  const cableIds = new Set<string>();
  for (const entry of data.cables) {
    if (!record(entry) || !id(entry.id) || cableIds.has(entry.id)) throw new Error("ID de cabo inválido ou duplicado.");
    const item: Cable = { id: entry.id, from: endpoint(entry.from), to: endpoint(entry.to) };
    const error = cableError(board, item.from, item.to);
    if (error) throw new Error("Cabo inválido: " + error);
    cableIds.add(item.id);
    board.cables.push(item);
  }
  return board;
}
export function downloadBoard(board: Board) {
  const blob = new Blob([JSON.stringify(board, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "pedalboard-de-papel.json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
