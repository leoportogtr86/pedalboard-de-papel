import { describe, it, expect } from "vitest";
import { example } from "../src/application/examples";
import { cableError, hasCycle, traceSignal } from "../src/domain/routing";
import { decodeBoard } from "../src/adapters/board-file";

describe("roteamento por portas", () => {
  it("passa direto para a potência com loop desligado", () => {
    const trace = traceSignal(example("front"));
    expect(trace.status).toBe("ready");
    expect(trace.steps.map((s) => s.label)).toEqual(["Guitarra", "Drive", "Amp · pré e potência", "Caixa"]);
  });
  it("modela SEND e RETURN como estágios distintos do amp", () => {
    const board = example("loop");
    expect(hasCycle(board)).toBe(false);
    expect(traceSignal(board).steps.map((s) => s.label)).toEqual(
      ["Guitarra", "Drive", "Amp · pré", "Delay", "Reverb", "Amp · potência", "Caixa"],
    );
  });
  it("aponta o RETURN aberto e volta a funcionar depois de reconectar", () => {
    const board = example("loop");
    const cable = board.cables.pop()!;
    expect(traceSignal(board)).toMatchObject({ status: "broken", message: "Conecte Reverb · OUT ao RETURN de Amp para fechar o loop." });
    expect(cableError(board, cable.from, cable.to)).toBeUndefined();
    board.cables.push(cable);
    expect(traceSignal(board).status).toBe("ready");
  });
  it("diferencia porta invertida, cabo repetido e porta ocupada", () => {
    const board = example("loop");
    expect(cableError(board, { node: "drive", port: "IN" }, { node: "amp", port: "IN" })).toContain("saída a uma entrada");
    expect(cableError(board, { node: "drive", port: "OUT" }, { node: "amp", port: "IN" })).toContain("já existe");
    expect(cableError(board, { node: "drive", port: "OUT" }, { node: "amp", port: "RETURN" })).toContain("já tem um cabo");
  });
  it("rejeita uma realimentação por portas livres", () => {
    const board = example("loop");
    board.cables = board.cables.filter((c) => c.id === "delay-reverb");
    expect(cableError(board, { node: "reverb", port: "OUT" }, { node: "delay", port: "IN" })).toContain("ciclo");
  });
  it("mostra estado vazio quando não há guitarra", () => expect(traceSignal(example("blank")).status).toBe("empty"));
});

describe("arquivo de bancada", () => {
  it("restaura equipamentos, posições, cabos e loop", () => {
    const board = example("loop");
    expect(decodeBoard(JSON.stringify(board))).toEqual(board);
  });
  it("rejeita conexão com destino inexistente", () => {
    const board = example("loop");
    board.cables[0]!.to.node = "ausente";
    expect(() => decodeBoard(JSON.stringify(board))).toThrow("Cabo inválido");
  });
  it("rejeita versão desconhecida e JSON malformado", () => {
    expect(() => decodeBoard('{"version":2}')).toThrow("não reconhecido");
    expect(() => decodeBoard("{")).toThrow("JSON inválido");
  });
});
