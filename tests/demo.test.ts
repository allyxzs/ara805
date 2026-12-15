// demo.test.ts — a demo é determinística e os valores conferem.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  executarDemo, relatorioDemo, spriteDemo, framesDemo, tileDemo,
} from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { estatisticas, verificarTile } from "../src/pixel.ts";

test("navezinha 16×16 com os valores conferidos", () => {
  const bruto = spriteDemo();
  assert.equal(bruto.largura, 16);
  assert.equal(bruto.altura, 16);
  assert.equal(estatisticas(bruto).opacos, 98);
  assert.equal(estatisticas(bruto).coresUsadas, 5);
  const d = executarDemo();
  assert.equal(d.contornoPintados, 34);
  assert.equal(estatisticas(d.sprite).opacos, 132);
  assert.deepEqual(d.sprite.paleta, [
    "transparent", "#29ADFF", "#FFEC27", "#FF004D",
    "#5F574F", "#FFA300", "#1D2B53",
  ]);
});

test("animação de 4 frames e folha de sprites", () => {
  const frames = framesDemo();
  assert.equal(frames.length, 4);
  // frames ímpares têm a chama curta (menos pixels que os pares)
  assert.ok(estatisticas(frames[1]).opacos < estatisticas(frames[0]).opacos);
  const d = executarDemo();
  assert.match(d.folhaSVG, /viewBox="0 0 768 192"/);
  assert.match(d.folhaSVG, /4 frames de 16×16/);
});

test("tile tecido é contínuo (seamless)", () => {
  const v = verificarTile(tileDemo());
  assert.equal(v.continuoHorizontal, true);
  assert.equal(v.continuoVertical, true);
  assert.equal(v.desencontrosH + v.desencontrosV, 0);
  assert.equal(executarDemo().tileContinuo, true);
});

test("relatório da demo é determinístico e completo", () => {
  const r = relatorioDemo();
  assert.equal(relatorioDemo(), r);
  for (const trecho of [
    "navezinha 16×16", "98 pixels opacos", "34 pixels pintados",
    "4 frames", "seamless", "Dithering Bayer", "SVG (run-length)",
    "Game Boy (4)", "PICO-8 (16)",
  ]) {
    assert.ok(r.includes(trecho), `demo sem ${JSON.stringify(trecho)}`);
  }
});

test("gráfico determinístico com grade, frames e paleta", () => {
  const g = gerarGrafico();
  assert.equal(gerarGrafico(), g);
  assert.match(g, /viewBox="0 0 820 460"/);
  assert.match(g, /Navezinha no bastidor/);
  assert.match(g, /animação — 4 frames/);
  for (const cor of executarDemo().sprite.paleta.slice(1)) {
    assert.ok(g.includes(cor), `gráfico sem a meada ${cor}`);
  }
});

test("exportações medidas em bytes", () => {
  const d = executarDemo();
  assert.ok(d.exportacoes.svg > 0 && d.exportacoes.ppm > 0 && d.exportacoes.css > 0);
});
