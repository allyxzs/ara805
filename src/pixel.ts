// pixel.ts — núcleo do ARA 805 Pixel Art.
// Modelo de sprite (grade + paleta indexada, índice 0 = transparente),
// operações clássicas (espelhar, rotacionar, contorno automático,
// flood fill, dithering Bayer), exportadores reais (SVG com
// run-length, PPM P3, CSS box-shadow), folha de sprites, animação por
// frames, tiles com verificação de bordas contínuas (seamless) e
// paletas clássicas embutidas. Zero dependências.

export interface Sprite {
  nome: string;
  largura: number;
  altura: number;
  /** paleta[0] é sempre "transparent"; os demais são #RRGGBB. */
  paleta: string[];
  /** pixels[y][x] = índice na paleta. */
  pixels: number[][];
}

export class ErroPixel extends Error {}

export function validarSprite(s: Sprite): Sprite {
  if (!Number.isInteger(s.largura) || !Number.isInteger(s.altura) ||
      s.largura < 1 || s.altura < 1 || s.largura > 256 || s.altura > 256) {
    throw new ErroPixel("sprite precisa ter de 1×1 a 256×256");
  }
  if (!Array.isArray(s.paleta) || s.paleta.length < 1 || s.paleta.length > 256) {
    throw new ErroPixel("paleta precisa ter de 1 a 256 cores");
  }
  if (s.pixels.length !== s.altura) {
    throw new ErroPixel(`grade com ${s.pixels.length} linhas, esperado ${s.altura}`);
  }
  for (const linha of s.pixels) {
    if (linha.length !== s.largura) {
      throw new ErroPixel("linha da grade com largura errada");
    }
    for (const p of linha) {
      if (!Number.isInteger(p) || p < 0 || p >= s.paleta.length) {
        throw new ErroPixel(`índice de paleta inválido: ${p}`);
      }
    }
  }
  return s;
}

/** Cria sprite a partir de linhas de texto: '.' = transparente,
 *  demais caracteres mapeados por `mapa` (caractere → cor #RRGGBB). */
export function spriteDeTexto(
  nome: string,
  linhas: string[],
  mapa: Record<string, string>,
): Sprite {
  const altura = linhas.length;
  const largura = Math.max(...linhas.map((l) => l.length));
  const paleta: string[] = ["transparent"];
  const indice = new Map<string, number>();
  const pixels: number[][] = [];
  for (const linha of linhas) {
    const fileira: number[] = [];
    for (let x = 0; x < largura; x++) {
      const ch = linha[x] ?? ".";
      if (ch === "." || ch === " ") {
        fileira.push(0);
        continue;
      }
      const cor = mapa[ch];
      if (!cor) throw new ErroPixel(`caractere sem cor no mapa: ${JSON.stringify(ch)}`);
      if (!indice.has(cor)) {
        indice.set(cor, paleta.length);
        paleta.push(cor.toUpperCase());
      }
      fileira.push(indice.get(cor)!);
    }
    pixels.push(fileira);
  }
  return validarSprite({ nome, largura, altura, paleta, pixels });
}

export function clonar(s: Sprite): Sprite {
  return {
    nome: s.nome, largura: s.largura, altura: s.altura,
    paleta: [...s.paleta], pixels: s.pixels.map((l) => [...l]),
  };
}

/** Conta pixels opacos e cores usadas (sem contar transparente). */
export function estatisticas(s: Sprite): {
  opacos: number; transparentes: number; coresUsadas: number; preenchimento: number;
} {
  let opacos = 0;
  const usadas = new Set<number>();
  for (const linha of s.pixels) {
    for (const p of linha) {
      if (p !== 0) { opacos++; usadas.add(p); }
    }
  }
  const total = s.largura * s.altura;
  return {
    opacos,
    transparentes: total - opacos,
    coresUsadas: usadas.size,
    preenchimento: Math.round((opacos / total) * 1000) / 10,
  };
}

// --- operações ---

export function espelharHorizontal(s: Sprite): Sprite {
  const c = clonar(s);
  c.pixels = s.pixels.map((linha) => [...linha].reverse());
  return c;
}

export function espelharVertical(s: Sprite): Sprite {
  const c = clonar(s);
  c.pixels = [...s.pixels].reverse().map((linha) => [...linha]);
  return c;
}

/** Rotaciona 90° no sentido horário (largura e altura trocam). */
export function rotacionar90(s: Sprite): Sprite {
  const pixels: number[][] = [];
  for (let x = 0; x < s.largura; x++) {
    const fileira: number[] = [];
    for (let y = s.altura - 1; y >= 0; y--) fileira.push(s.pixels[y][x]);
    pixels.push(fileira);
  }
  return validarSprite({
    nome: s.nome, largura: s.altura, altura: s.largura,
    paleta: [...s.paleta], pixels,
  });
}

/** Contorno automático: todo pixel transparente vizinho (4-direções)
 *  de um pixel opaco vira a cor de contorno (entra na paleta se nova).
 *  Devolve também quantos pixels de contorno foram pintados. */
export function contorno(s: Sprite, corHex: string): { sprite: Sprite; pintados: number } {
  const cor = corHex.toUpperCase();
  const c = clonar(s);
  let idx = c.paleta.indexOf(cor);
  if (idx < 0) { idx = c.paleta.length; c.paleta.push(cor); }
  let pintados = 0;
  for (let y = 0; y < s.altura; y++) {
    for (let x = 0; x < s.largura; x++) {
      if (s.pixels[y][x] !== 0) continue;
      const vizinhos = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
      if (vizinhos.some(([vx, vy]) =>
        vx >= 0 && vy >= 0 && vx < s.largura && vy < s.altura && s.pixels[vy][vx] !== 0)) {
        c.pixels[y][x] = idx;
        pintados++;
      }
    }
  }
  return { sprite: validarSprite(c), pintados };
}

/** Flood fill (balde de tinta) a partir de (x, y) com o índice dado.
 *  Devolve quantos pixels mudaram. */
export function floodFill(s: Sprite, x: number, y: number, indiceNovo: number): { sprite: Sprite; pintados: number } {
  if (x < 0 || y < 0 || x >= s.largura || y >= s.altura) {
    throw new ErroPixel(`ponto (${x},${y}) fora do sprite ${s.largura}×${s.altura}`);
  }
  if (!Number.isInteger(indiceNovo) || indiceNovo < 0 || indiceNovo >= s.paleta.length) {
    throw new ErroPixel(`índice de paleta inválido: ${indiceNovo}`);
  }
  const alvo = s.pixels[y][x];
  const c = clonar(s);
  if (alvo === indiceNovo) return { sprite: c, pintados: 0 };
  let pintados = 0;
  const pilha: [number, number][] = [[x, y]];
  while (pilha.length > 0) {
    const [cx, cy] = pilha.pop()!;
    if (cx < 0 || cy < 0 || cx >= s.largura || cy >= s.altura) continue;
    if (c.pixels[cy][cx] !== alvo) continue;
    c.pixels[cy][cx] = indiceNovo;
    pintados++;
    pilha.push([cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]);
  }
  return { sprite: validarSprite(c), pintados };
}

/** Matriz de Bayer 4×4 (limiares ordenados 0..15). */
export const BAYER4: number[][] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** Dithering Bayer: quantiza um degradê horizontal de `niveis` tons
 *  (0..1) para a paleta dada, com o padrão ordenado clássico.
 *  É como os sprites antigos fingiam mais cores do que tinham. */
export function ditheringBayer(
  largura: number, altura: number, cores: string[],
): Sprite {
  if (cores.length < 2) throw new ErroPixel("dithering precisa de pelo menos 2 cores");
  const paleta = ["transparent", ...cores.map((c) => c.toUpperCase())];
  const pixels: number[][] = [];
  for (let y = 0; y < altura; y++) {
    const fileira: number[] = [];
    for (let x = 0; x < largura; x++) {
      const t = largura === 1 ? 0 : x / (largura - 1); // degradê 0→1
      const escala = t * (cores.length - 1);
      const base = Math.floor(escala);
      const fracao = escala - base;
      const limiar = (BAYER4[y % 4][x % 4] + 0.5) / 16;
      const idx = Math.min(cores.length - 1, base + (fracao > limiar ? 1 : 0));
      fileira.push(idx + 1);
    }
    pixels.push(fileira);
  }
  return validarSprite({ nome: "dithering-bayer", largura, altura, paleta, pixels });
}

// --- exportadores ---

function escaparXML(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** SVG com um <rect> por corrida horizontal (run-length) da mesma cor:
 *  arquivo pequeno e nítido em qualquer tamanho (shape-rendering crisp). */
export function exportarSVG(s: Sprite, escala = 16): string {
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.largura * escala} ${s.altura * escala}" shape-rendering="crispEdges" role="img">`,
    `<title>${escaparXML(s.nome)} — sprite ${s.largura}×${s.altura}</title>`,
  ];
  for (let y = 0; y < s.altura; y++) {
    let x = 0;
    while (x < s.largura) {
      const idx = s.pixels[y][x];
      let fim = x + 1;
      while (fim < s.largura && s.pixels[y][fim] === idx) fim++;
      if (idx !== 0) {
        partes.push(
          `<rect x="${x * escala}" y="${y * escala}" width="${(fim - x) * escala}" height="${escala}" fill="${s.paleta[idx]}"/>`,
        );
      }
      x = fim;
    }
  }
  partes.push("</svg>");
  return partes.join("\n") + "\n";
}

function rgbDe(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** PPM P3 (texto) — transparente vira o fundo dado (padrão branco). */
export function exportarPPM(s: Sprite, fundo = "#FFFFFF"): string {
  const linhas = ["P3", `# ${s.nome} — ARA 805 Pixel Art`, `${s.largura} ${s.altura}`, "255"];
  for (let y = 0; y < s.altura; y++) {
    const celulas: string[] = [];
    for (let x = 0; x < s.largura; x++) {
      const idx = s.pixels[y][x];
      const [r, g, b] = rgbDe(idx === 0 ? fundo : s.paleta[idx]);
      celulas.push(`${r} ${g} ${b}`);
    }
    linhas.push(celulas.join("  "));
  }
  return linhas.join("\n") + "\n";
}

/** CSS box-shadow: um elemento de 1 pixel (escalado) pinta o sprite
 *  inteiro — truque clássico de pixel art só com CSS. */
export function exportarCSS(s: Sprite, escala = 12): string {
  const sombras: string[] = [];
  for (let y = 0; y < s.altura; y++) {
    for (let x = 0; x < s.largura; x++) {
      const idx = s.pixels[y][x];
      if (idx === 0 || (x === 0 && y === 0)) continue;
      sombras.push(`${x * escala}px ${y * escala}px 0 0 ${s.paleta[idx]}`);
    }
  }
  const origem = s.pixels[0][0] === 0 ? "transparent" : s.paleta[s.pixels[0][0]];
  return [
    `/* ${s.nome} — ${s.largura}×${s.altura}, escala ${escala}px (ARA 805) */`,
    `.sprite-${s.nome.replace(/[^a-z0-9-]/gi, "-").toLowerCase()} {`,
    `  width: ${escala}px; height: ${escala}px;`,
    `  background: ${origem};`,
    `  box-shadow:`,
    sombras.map((sh, i) => `    ${sh}${i === sombras.length - 1 ? ";" : ","}`).join("\n"),
    `}`,
    "",
  ].join("\n");
}

// --- folha de sprites e animação ---

/** Junta frames lado a lado numa folha (spritesheet) SVG, com grade. */
export function folhaDeSprites(frames: Sprite[], escala = 12): string {
  if (frames.length === 0) throw new ErroPixel("folha precisa de pelo menos 1 frame");
  const w = frames[0].largura;
  const h = frames[0].altura;
  for (const f of frames) {
    if (f.largura !== w || f.altura !== h) {
      throw new ErroPixel("todos os frames da folha precisam ter o mesmo tamanho");
    }
  }
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * escala * frames.length} ${h * escala}" shape-rendering="crispEdges" role="img">`,
    `<title>Folha de sprites — ${frames.length} frames de ${w}×${h}</title>`,
  ];
  frames.forEach((frame, fi) => {
    for (let y = 0; y < h; y++) {
      let x = 0;
      while (x < w) {
        const idx = frame.pixels[y][x];
        let fim = x + 1;
        while (fim < w && frame.pixels[y][fim] === idx) fim++;
        if (idx !== 0) {
          partes.push(
            `<rect x="${(fi * w + x) * escala}" y="${y * escala}" width="${(fim - x) * escala}" height="${escala}" fill="${frame.paleta[idx]}"/>`,
          );
        }
        x = fim;
      }
    }
    partes.push(
      `<rect x="${fi * w * escala}" y="0" width="${w * escala}" height="${h * escala}" fill="none" stroke="#888" stroke-width="1"/>`,
    );
  });
  partes.push("</svg>");
  return partes.join("\n") + "\n";
}

/** Desloca o conteúdo do sprite (com recorte nas bordas). */
export function deslocar(s: Sprite, dx: number, dy: number): Sprite {
  const pixels = Array.from({ length: s.altura }, () => new Array(s.largura).fill(0));
  for (let y = 0; y < s.altura; y++) {
    for (let x = 0; x < s.largura; x++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < s.largura && ny < s.altura) {
        pixels[ny][nx] = s.pixels[y][x];
      }
    }
  }
  return { nome: s.nome, largura: s.largura, altura: s.altura, paleta: [...s.paleta], pixels };
}

// --- tiles contínuos (seamless) ---

export interface VerificacaoTile {
  continuoHorizontal: boolean;
  continuoVertical: boolean;
  /** pares de borda que não combinam (esquerda×direita / topo×base). */
  desencontrosH: number;
  desencontrosV: number;
}

/** Um tile é contínuo (seamless) quando a coluna da esquerda combina
 *  com a da direita e a linha do topo com a da base — assim ele
 *  repete sem costura visível. */
export function verificarTile(s: Sprite): VerificacaoTile {
  let desencontrosH = 0;
  let desencontrosV = 0;
  for (let y = 0; y < s.altura; y++) {
    if (s.pixels[y][0] !== s.pixels[y][s.largura - 1]) desencontrosH++;
  }
  for (let x = 0; x < s.largura; x++) {
    if (s.pixels[0][x] !== s.pixels[s.altura - 1][x]) desencontrosV++;
  }
  return {
    continuoHorizontal: desencontrosH === 0,
    continuoVertical: desencontrosV === 0,
    desencontrosH,
    desencontrosV,
  };
}

// --- paletas clássicas embutidas ---

export interface PaletaClassica {
  nome: string;
  origem: string;
  cores: string[];
}

export const PALETAS_CLASSICAS: PaletaClassica[] = [
  {
    nome: "Game Boy",
    origem: "4 tons de verde do portátil de 1989",
    cores: ["#0F380F", "#306230", "#8BAC0F", "#9BBC0F"],
  },
  {
    nome: "PICO-8",
    origem: "16 cores do console de fantasia",
    cores: [
      "#000000", "#1D2B53", "#7E2553", "#008751", "#AB5236", "#5F574F",
      "#C2C3C7", "#FFF1E8", "#FF004D", "#FFA300", "#FFEC27", "#00E436",
      "#29ADFF", "#83769C", "#FF77A8", "#FFCCAA",
    ],
  },
  {
    nome: "CGA",
    origem: "16 cores do adaptador IBM de 1981",
    cores: [
      "#000000", "#0000AA", "#00AA00", "#00AAAA", "#AA0000", "#AA00AA",
      "#AA5500", "#AAAAAA", "#555555", "#5555FF", "#55FF55", "#55FFFF",
      "#FF5555", "#FF55FF", "#FFFF55", "#FFFFFF",
    ],
  },
  {
    nome: "Resurrect 64 (recorte)",
    origem: "recorte quente da paleta da comunidade pixel art",
    cores: [
      "#2E222F", "#3E3546", "#625565", "#966C6C", "#AB947A", "#694F62",
      "#7F708A", "#9BABB2", "#C7DCD0", "#FFFFFF", "#6E2727", "#B33831",
      "#EA4F36", "#F57D4A", "#AE2334", "#E83B3B",
    ],
  },
];
