// pixel.test.ts — núcleo: modelo, operações, exportadores, tile, paletas.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  spriteDeTexto, espelharHorizontal, espelharVertical, rotacionar90,
  contorno, floodFill, ditheringBayer, BAYER4, exportarSVG, exportarPPM,
  exportarCSS, folhaDeSprites, deslocar, verificarTile, estatisticas,
  validarSprite, PALETAS_CLASSICAS, ErroPixel,
} from "../src/pixel.ts";

const MAPA = { X: "#FF004D", O: "#FFEC27" };
function quadradinho() {
  return spriteDeTexto("quad", ["XX.", "XO.", "..."], MAPA);
}

test("spriteDeTexto monta grade + paleta indexada (0 = transparente)", () => {
  const s = quadradinho();
  assert.equal(s.largura, 3);
  assert.equal(s.altura, 3);
  assert.deepEqual(s.paleta, ["transparent", "#FF004D", "#FFEC27"]);
  assert.deepEqual(s.pixels[0], [1, 1, 0]);
  assert.deepEqual(s.pixels[1], [1, 2, 0]);
  const e = estatisticas(s);
  assert.equal(e.opacos, 4);
  assert.equal(e.coresUsadas, 2);
  assert.throws(() => spriteDeTexto("x", ["?"], MAPA), ErroPixel);
});

test("espelhar horizontal e vertical", () => {
  const s = quadradinho();
  assert.deepEqual(espelharHorizontal(s).pixels[0], [0, 1, 1]);
  assert.deepEqual(espelharVertical(s).pixels[2], [1, 1, 0]);
  // espelhar duas vezes volta ao original
  assert.deepEqual(espelharHorizontal(espelharHorizontal(s)).pixels, s.pixels);
});

test("rotacionar 90° troca dimensões e 4 giros voltam", () => {
  const s = spriteDeTexto("ret", ["XXO", "..."], MAPA);
  const r = rotacionar90(s);
  assert.equal(r.largura, 2);
  assert.equal(r.altura, 3);
  assert.deepEqual(r.pixels, [[0, 1], [0, 1], [0, 2]]);
  let volta = s;
  for (let i = 0; i < 4; i++) volta = rotacionar90(volta);
  assert.deepEqual(volta.pixels, s.pixels);
});

test("contorno automático pinta só vizinhos transparentes", () => {
  const s = spriteDeTexto("ponto", ["...", ".X.", "..."], MAPA);
  const { sprite, pintados } = contorno(s, "#000000");
  assert.equal(pintados, 4); // cima, baixo, esquerda, direita (sem diagonais)
  assert.equal(sprite.paleta[sprite.pixels[0][1]], "#000000");
  assert.equal(sprite.pixels[0][0], 0); // canto diagonal fica transparente
  // cor já existente não duplica na paleta
  const deNovo = contorno(sprite, "#000000");
  assert.equal(deNovo.sprite.paleta.length, sprite.paleta.length);
});

test("flood fill preenche a região conectada e conta", () => {
  const s = spriteDeTexto("balde", ["XXO", "X..", "..X"], MAPA);
  const { sprite, pintados } = floodFill(s, 2, 1, 2);
  assert.equal(pintados, 4); // todos os transparentes conectados
  assert.equal(sprite.pixels[1][2], 2);
  assert.equal(sprite.pixels[2][2], 1); // X isolado não muda
  assert.equal(floodFill(s, 0, 0, 1).pintados, 0); // mesma cor: nada
  assert.throws(() => floodFill(s, 9, 0, 1), ErroPixel);
  assert.throws(() => floodFill(s, 0, 0, 99), ErroPixel);
});

test("dithering Bayer usa a matriz 4×4 e todos os tons", () => {
  assert.deepEqual(BAYER4[0], [0, 8, 2, 10]);
  const d = ditheringBayer(32, 12, ["#9BBC0F", "#8BAC0F", "#306230", "#0F380F"]);
  assert.equal(estatisticas(d).coresUsadas, 4);
  assert.equal(estatisticas(d).opacos, 32 * 12);
  // pontas do degradê: esquerda clara, direita escura
  assert.equal(d.paleta[d.pixels[0][0]], "#9BBC0F");
  assert.equal(d.paleta[d.pixels[0][31]], "#0F380F");
  assert.throws(() => ditheringBayer(4, 4, ["#000000"]), ErroPixel);
});

test("exportar SVG usa run-length (1 rect por corrida)", () => {
  const s = spriteDeTexto("linha", ["XXXX", "X..X"], MAPA);
  const svg = exportarSVG(s, 10);
  assert.match(svg, /viewBox="0 0 40 20"/);
  assert.equal((svg.match(/<rect/g) ?? []).length, 3); // XXXX, X, X
  assert.match(svg, /width="40"/);
  assert.match(svg, /shape-rendering="crispEdges"/);
});

test("exportar PPM P3 e CSS box-shadow", () => {
  const s = quadradinho();
  const ppm = exportarPPM(s);
  assert.match(ppm, /^P3\n# quad/);
  assert.match(ppm, /\n3 3\n255\n/);
  assert.match(ppm, /255 0 77/); // #FF004D
  assert.match(ppm, /255 255 255/); // transparente vira fundo branco
  const css = exportarCSS(s, 10);
  assert.match(css, /\.sprite-quad \{/);
  assert.match(css, /box-shadow:/);
  assert.match(css, /10px 0px 0 0 #FF004D/);
});

test("folha de sprites junta frames e exige mesmo tamanho", () => {
  const a = quadradinho();
  const folha = folhaDeSprites([a, espelharHorizontal(a)], 10);
  assert.match(folha, /viewBox="0 0 60 30"/);
  assert.match(folha, /2 frames de 3×3/);
  const outro = spriteDeTexto("outro", ["XX"], MAPA);
  assert.throws(() => folhaDeSprites([a, outro]), ErroPixel);
  assert.throws(() => folhaDeSprites([]), ErroPixel);
});

test("deslocar move com recorte nas bordas", () => {
  const s = quadradinho();
  const d = deslocar(s, 1, 0);
  assert.deepEqual(d.pixels[0], [0, 1, 1]);
  assert.equal(estatisticas(deslocar(s, 0, -5)).opacos, 0);
});

test("verificarTile detecta costura e continuidade", () => {
  const continuo = spriteDeTexto("tile", ["X.X", "...", "X.X"], MAPA);
  const v = verificarTile(continuo);
  assert.equal(v.continuoHorizontal, true);
  assert.equal(v.continuoVertical, true);
  const comCostura = spriteDeTexto("tile", ["X..", "...", "..X"], MAPA);
  const v2 = verificarTile(comCostura);
  assert.equal(v2.continuoHorizontal, false);
  assert.ok(v2.desencontrosH > 0);
});

test("paletas clássicas embutidas", () => {
  const nomes = PALETAS_CLASSICAS.map((p) => p.nome);
  assert.deepEqual(nomes, ["Game Boy", "PICO-8", "CGA", "Resurrect 64 (recorte)"]);
  assert.deepEqual(PALETAS_CLASSICAS[0].cores, ["#0F380F", "#306230", "#8BAC0F", "#9BBC0F"]);
  assert.equal(PALETAS_CLASSICAS[1].cores.length, 16);
  for (const p of PALETAS_CLASSICAS) {
    for (const cor of p.cores) assert.match(cor, /^#[0-9A-F]{6}$/);
  }
});

test("validarSprite recusa grade torta e índice fora da paleta", () => {
  assert.throws(() => validarSprite({
    nome: "x", largura: 2, altura: 1, paleta: ["transparent"], pixels: [[0, 5]],
  }), ErroPixel);
  assert.throws(() => validarSprite({
    nome: "x", largura: 2, altura: 2, paleta: ["transparent"], pixels: [[0, 0]],
  }), ErroPixel);
});
