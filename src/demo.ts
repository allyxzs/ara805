// demo.ts — demonstração determinística e offline do ARA 805:
// a navezinha 16×16 (com contorno automático), animação de 4 frames,
// tile de tecido contínuo, dithering Bayer em verde Game Boy e os
// três exportadores medidos em bytes. Mesmos valores em qualquer clone.

import {
  type Sprite, spriteDeTexto, contorno, deslocar, verificarTile,
  ditheringBayer, exportarSVG, exportarPPM, exportarCSS,
  folhaDeSprites, estatisticas, PALETAS_CLASSICAS,
} from "./pixel.ts";

const MAPA_NAVE: Record<string, string> = {
  B: "#29ADFF", // azul PICO-8
  Y: "#FFEC27", // amarelo da janela/chama
  R: "#FF004D", // vermelho das asas
  G: "#5F574F", // cinza do casco
  O: "#FFA300", // laranja da chama
};

const LINHAS_NAVE = [
  "................",
  ".......BB.......",
  "......BBBB......",
  "......BYYB......",
  ".....BBYYBB.....",
  ".....BBBBBB.....",
  "....BBBBBBBB....",
  "...RBBBBBBBBR...",
  "..RRBBBBBBBBRR..",
  "..RRRBBGGBBRRR..",
  "...RRBBBBBBRR...",
  "....RRRGGRRR....",
  "......OOOO......",
  ".....OYYYYO.....",
  "......YOOY......",
  ".......OO.......",
];

export function spriteDemo(): Sprite {
  return spriteDeTexto("navezinha", LINHAS_NAVE, MAPA_NAVE);
}

/** Navezinha com contorno automático escuro (o sprite "pronto"). */
export function spriteDemoComContorno(): { sprite: Sprite; pintados: number } {
  return contorno(spriteDemo(), "#1D2B53");
}

/** Animação de voo: 4 frames, balanço vertical + chama pulsando. */
export function framesDemo(): Sprite[] {
  const { sprite } = spriteDemoComContorno();
  const balanco = [0, -1, -1, 0];
  return balanco.map((dy, i) => {
    const frame = deslocar(sprite, 0, dy);
    frame.nome = `navezinha-frame-${i + 1}`;
    if (i % 2 === 1) {
      // chama curta nos frames ímpares: apaga a última fileira acesa
      for (let y = frame.altura - 1; y >= 0; y--) {
        if (frame.pixels[y].some((p) => p !== 0)) {
          frame.pixels[y] = frame.pixels[y].map(() => 0);
          break;
        }
      }
    }
    return frame;
  });
}

export function tileDemo(): Sprite {
  return spriteDeTexto("tecido", [
    "XccXXccX",
    "cXccccXc",
    "ccXccXcc",
    "cccXXccc",
    "cccXXccc",
    "ccXccXcc",
    "cXccccXc",
    "XccXXccX",
  ], { X: "#B33831", c: "#F2E8CF" });
}

export interface ResultadoDemo {
  sprite: Sprite;
  contornoPintados: number;
  frames: Sprite[];
  folhaSVG: string;
  tile: Sprite;
  tileContinuo: boolean;
  dithering: Sprite;
  exportacoes: { svg: number; ppm: number; css: number };
}

export function executarDemo(): ResultadoDemo {
  const { sprite, pintados } = spriteDemoComContorno();
  const frames = framesDemo();
  const tile = tileDemo();
  const verif = verificarTile(tile);
  const gameBoy = PALETAS_CLASSICAS[0].cores;
  const dithering = ditheringBayer(32, 12, [...gameBoy].reverse());
  return {
    sprite,
    contornoPintados: pintados,
    frames,
    folhaSVG: folhaDeSprites(frames, 12),
    tile,
    tileContinuo: verif.continuoHorizontal && verif.continuoVertical,
    dithering,
    exportacoes: {
      svg: Buffer.byteLength(exportarSVG(sprite)),
      ppm: Buffer.byteLength(exportarPPM(sprite)),
      css: Buffer.byteLength(exportarCSS(sprite)),
    },
  };
}

export function relatorioDemo(): string {
  const d = executarDemo();
  const bruto = estatisticas(spriteDemo());
  const pronto = estatisticas(d.sprite);
  const linhas: string[] = [];
  linhas.push("ARA 805 — Pixel Art · bastidor de bordado (demo determinística)");
  linhas.push(
    `Sprite: navezinha ${d.sprite.largura}×${d.sprite.altura} · ` +
    `${bruto.opacos} pixels opacos (${bruto.preenchimento}% da grade) · ` +
    `${bruto.coresUsadas} cores + transparente`,
  );
  linhas.push(
    `Contorno automático #1D2B53: ${d.contornoPintados} pixels pintados → ` +
    `${pronto.opacos} opacos (${pronto.preenchimento}%), ${pronto.coresUsadas} cores`,
  );
  linhas.push(
    `Paleta: ${d.sprite.paleta.slice(1).join(" ")}`,
  );
  linhas.push(
    `Animação: ${d.frames.length} frames (balanço + chama pulsando) · ` +
    `folha de sprites SVG de ${Buffer.byteLength(d.folhaSVG)} bytes ` +
    `(${d.frames.length * d.sprite.largura * 12}×${d.sprite.altura * 12} a 12px/pixel)`,
  );
  linhas.push(
    `Tile tecido ${d.tile.largura}×${d.tile.altura}: bordas ` +
    (d.tileContinuo ? "contínuas (seamless) — repete sem costura" : "COM costura"),
  );
  const dit = estatisticas(d.dithering);
  linhas.push(
    `Dithering Bayer 4×4: degradê ${d.dithering.largura}×${d.dithering.altura} ` +
    `nos ${dit.coresUsadas} verdes do Game Boy (${PALETAS_CLASSICAS[0].cores.join(" ")})`,
  );
  linhas.push(
    `Exportações da navezinha: SVG (run-length) ${d.exportacoes.svg} bytes · ` +
    `PPM P3 ${d.exportacoes.ppm} bytes · CSS box-shadow ${d.exportacoes.css} bytes`,
  );
  linhas.push(
    `Paletas clássicas embutidas: ${PALETAS_CLASSICAS.map((p) => `${p.nome} (${p.cores.length})`).join(" · ")}`,
  );
  linhas.push("Tudo local: nenhum ponto saiu deste bastidor.");
  return linhas.join("\n") + "\n";
}
