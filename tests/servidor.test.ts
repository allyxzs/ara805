// servidor.test.ts — API JSON em 127.0.0.1, porta efêmera.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base: string;

async function chamar(caminho: string, metodo = "GET", corpo?: unknown) {
  const r = await fetch(`${base}${caminho}`, {
    method: metodo,
    headers: { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: r.status, dados: (await r.json().catch(() => ({}))) as Record<string, any> };
}

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("GET / serve o bastidor de bordado sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /bastidor de bordado/);
  assert.match(html, /meadas/);
  assert.match(html, /caixa de costura/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)/);
});

test("saúde, demo e paletas", async () => {
  const saude = await chamar("/api/health");
  assert.equal(saude.status, 200);
  assert.equal(saude.dados.agente, "ara805-pixel-art");
  assert.equal(saude.dados.porta, 8050);
  const demo = await chamar("/api/demo");
  assert.equal(demo.status, 200);
  assert.equal(demo.dados.sprite.nome, "navezinha");
  assert.equal(demo.dados.frames.length, 4);
  assert.equal(demo.dados.tileContinuo, true);
  const paletas = await chamar("/api/paletas");
  assert.equal(paletas.dados.paletas.length, 4);
  assert.equal(paletas.dados.paletas[0].nome, "Game Boy");
});

test("operações no sprite via API", async () => {
  const demo = await chamar("/api/demo");
  const sprite = demo.dados.sprite;
  const espelhado = await chamar("/api/operacao", "POST", { operacao: "espelhar", sprite });
  assert.equal(espelhado.status, 200);
  assert.deepEqual(
    espelhado.dados.sprite.pixels[1],
    [...sprite.pixels[1]].reverse(),
  );
  const contorno = await chamar("/api/operacao", "POST", {
    operacao: "contorno", sprite, cor: "#000000",
  });
  assert.equal(contorno.status, 200);
  assert.ok(contorno.dados.pintados > 0);
  const exportado = await chamar("/api/operacao", "POST", {
    operacao: "exportar", sprite, formato: "css",
  });
  assert.match(exportado.dados.conteudo, /box-shadow:/);
  const tile = await chamar("/api/operacao", "POST", {
    operacao: "verificar-tile", sprite: demo.dados.tile,
  });
  assert.equal(tile.dados.tile.continuoHorizontal, true);
});

test("erros 400/404/405", async () => {
  const demo = await chamar("/api/demo");
  const sprite = demo.dados.sprite;
  assert.equal((await chamar("/api/operacao", "POST", { operacao: "voar", sprite })).status, 400);
  assert.equal((await chamar("/api/operacao", "POST", { operacao: "exportar", sprite, formato: "png" })).status, 400);
  assert.equal((await chamar("/api/operacao", "POST", { operacao: "espelhar", sprite: { nome: "x" } })).status, 400);
  assert.equal((await chamar("/api/operacao")).status, 405);
  assert.equal((await chamar("/nada")).status, 404);
});
