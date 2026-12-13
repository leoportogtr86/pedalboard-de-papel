import { type Board, type Endpoint, type Gear, type Port, ports, portKey, samePort } from "./board";

type Link = { to: Endpoint; cable?: string; stage?: string };
type Links = Map<string, Link>;
const end = (node: string, port: Port): Endpoint => ({ node, port });

function internalLinks(gear: Gear): Array<[Endpoint, Link]> {
  const ref = (p: Port) => end(gear.id, p);
  if (gear.kind === "guitar" || gear.kind === "cab") return [];
  if (gear.kind !== "amp") return [[ref("IN"), { to: ref("OUT"), stage: gear.name }]];
  if (!gear.loop) return [[ref("IN"), { to: ref("OUT"), stage: gear.name + " · pré e potência" }]];
  return [
    [ref("IN"), { to: ref("SEND"), stage: gear.name + " · pré" }],
    [ref("RETURN"), { to: ref("OUT"), stage: gear.name + " · potência" }],
  ];
}

function graph(board: Board): Links {
  return new Map([
    ...board.gear.flatMap(internalLinks).map(([from, link]): [string, Link] => [portKey(from), link]),
    ...board.cables.map(({ id, from, to }): [string, Link] => [portKey(from), { to, cable: id }]),
  ]);
}

function reaches(links: Links, start: Endpoint, target: Endpoint): boolean {
  const seen = new Set<string>();
  let next: Endpoint | undefined = start;
  while (next) {
    if (samePort(next, target)) return true;
    const key = portKey(next);
    if (seen.has(key)) break;
    seen.add(key);
    next = links.get(key)?.to;
  }
  return false;
}

export function cableError(board: Board, from: Endpoint, to: Endpoint): string | undefined {
  const source = board.gear.find((g) => g.id === from.node);
  const target = board.gear.find((g) => g.id === to.node);
  if (!source || !target || !ports(source.kind).outputs.includes(from.port) ||
      !ports(target.kind).inputs.includes(to.port)) return "Ligue uma saída a uma entrada.";
  if (board.cables.some((c) => samePort(c.from, from) && samePort(c.to, to))) return "Esse cabo já existe.";
  if (board.cables.some((c) => samePort(c.from, from) || samePort(c.to, to))) return "Uma das portas já tem um cabo. Remova-o antes de ligar outro.";
  if (reaches(graph(board), to, from)) return "Esse cabo fecharia um ciclo. O sinal precisa seguir em direção à saída.";
}

export function hasCycle(board: Board): boolean {
  const links = graph(board);
  return [...links].some(([key, link]) => {
    const [node, port] = key.split(":");
    return node !== undefined && reaches(links, link.to, { node, port: port as Port });
  });
}

export type Step = { label: string; node: string; cable?: string };
export type Trace = { status: "empty" | "broken" | "ready"; message: string; steps: Step[]; cables: string[] };

export function traceSignal(board: Board): Trace {
  const guitar = board.gear.find((g) => g.kind === "guitar");
  if (!guitar) return { status: "empty", message: "Adicione uma guitarra para começar o percurso.", steps: [], cables: [] };
  const steps: Step[] = [{ label: guitar.name, node: guitar.id }];
  const cables: string[] = [];
  const links = graph(board);
  const seen = new Set<string>();
  let ref = end(guitar.id, "OUT");
  let pendingCable: string | undefined;
  let waitingReturn: string | undefined;
  while (!seen.has(portKey(ref))) {
    const key = portKey(ref);
    seen.add(key);
    const gear = board.gear.find((g) => g.id === ref.node);
    if (!gear) break;
    if (gear.kind === "cab") {
      steps.push({ label: gear.name, node: gear.id, cable: pendingCable });
      return { status: "ready", message: "O sinal chegou à caixa.", steps, cables };
    }
    const link = links.get(key);
    if (!link) {
      const message = ref.port === "RETURN" && gear.kind === "amp" && !gear.loop
        ? gear.name + " está com o loop desligado. Ligue o loop ou conecte o sinal em IN."
        : waitingReturn
          ? "Conecte " + gear.name + " · " + ref.port + " ao RETURN de " + waitingReturn + " para fechar o loop."
          : "Conecte " + gear.name + " · " + ref.port + " à próxima entrada ou à caixa.";
      return { status: "broken", message, steps, cables };
    }
    if (ref.port === "SEND") waitingReturn = gear.name;
    if (ref.port === "RETURN") waitingReturn = undefined;
    if (link.stage) steps.push({ label: link.stage, node: gear.id, cable: pendingCable });
    if (link.cable) { pendingCable = link.cable; cables.push(link.cable); }
    ref = link.to;
  }
  return { status: "broken", message: "A rota está interrompida. Confira os cabos da bancada.", steps, cables };
}
