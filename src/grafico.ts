// grafico.ts — assets/grafico.svg gerado pelo próprio código:
// a navezinha ampliada sobre a grade do tecido, os 4 frames da
// animação em tira e as meadas da paleta. Determinístico byte a byte.

import { executarDemo } from "./demo.ts";
import type { Sprite } from "./pixel.ts";

function rectsDoSprite(s: Sprite, ox: number, oy: number, escala: number): string[] {
  const partes: string[] = [];
  for (let y = 0; y < s.altura; y++) {
    let x = 0;
    while (x < s.largura) {
      const idx = s.pixels[y][x];
      let fim = x + 1;
      while (fim < s.largura && s.pixels[y][fim] === idx) fim++;
      if (idx !== 0) {
        partes.push(
          `<rect x="${ox + x * escala}" y="${oy + y * escala}" width="${(fim - x) * escala}" height="${escala}" fill="${s.paleta[idx]}"/>`,
        );
      }
      x = fim;
    }
  }
  return partes;
}

export function gerarGrafico(): string {
  const d = executarDemo();
  const s = d.sprite;
  const escala = 17;
  const ox = 64;
  const oy = 92;
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 460" shape-rendering="crispEdges" role="img">`,
    `<title>Navezinha 16×16 ampliada com grade, frames da animação e paleta</title>`,
    // tecido xadrez do bastidor
    `<rect width="820" height="460" fill="#f3ead6"/>`,
  ];
  for (let x = 0; x < 820; x += 34) {
    partes.push(`<rect x="${x}" y="0" width="17" height="460" fill="#eadfc4"/>`);
  }
  for (let y = 0; y < 460; y += 34) {
    partes.push(`<rect x="0" y="${y}" width="820" height="17" fill="#e2d3ae" opacity="0.55"/>`);
  }
  partes.push(
    `<text x="48" y="52" font-family="Georgia, serif" font-size="27" fill="#4a3220">Navezinha no bastidor — sprite ${s.largura}×${s.altura}</text>`,
    `<text x="48" y="76" font-size="14" fill="#7a5c3d">contorno automático de ${d.contornoPintados} pixels · paleta indexada · grade de ponto-cruz</text>`,
  );
  // fundo da grade + sprite ampliado
  partes.push(
    `<rect x="${ox}" y="${oy}" width="${s.largura * escala}" height="${s.altura * escala}" fill="#fdf8ec" stroke="#a97c50" stroke-width="2"/>`,
    ...rectsDoSprite(s, ox, oy, escala),
  );
  for (let i = 0; i <= s.largura; i++) {
    partes.push(`<line x1="${ox + i * escala}" y1="${oy}" x2="${ox + i * escala}" y2="${oy + s.altura * escala}" stroke="#c9b18a" stroke-width="0.7"/>`);
  }
  for (let i = 0; i <= s.altura; i++) {
    partes.push(`<line x1="${ox}" y1="${oy + i * escala}" x2="${ox + s.largura * escala}" y2="${oy + i * escala}" stroke="#c9b18a" stroke-width="0.7"/>`);
  }
  // tira de frames à direita
  partes.push(
    `<text x="392" y="122" font-family="Georgia, serif" font-size="18" fill="#4a3220">animação — 4 frames</text>`,
  );
  d.frames.forEach((frame, i) => {
    const fx = 392 + i * 104;
    const fy = 136;
    partes.push(
      `<rect x="${fx}" y="${fy}" width="96" height="96" fill="#fdf8ec" stroke="#a97c50"/>`,
      ...rectsDoSprite(frame, fx, fy, 6),
      `<text x="${fx + 48}" y="${fy + 114}" text-anchor="middle" font-size="12" fill="#7a5c3d">frame ${i + 1}</text>`,
    );
  });
  // meadas da paleta
  partes.push(
    `<text x="392" y="288" font-family="Georgia, serif" font-size="18" fill="#4a3220">meadas da paleta</text>`,
  );
  s.paleta.slice(1).forEach((cor, i) => {
    const mx = 392 + i * 68;
    partes.push(
      `<rect x="${mx}" y="302" width="52" height="64" rx="9" fill="${cor}" stroke="#4a3220"/>`,
      `<rect x="${mx + 6}" y="302" width="40" height="12" fill="#d9c9a3" stroke="#4a3220"/>`,
      `<text x="${mx + 26}" y="384" text-anchor="middle" font-family="monospace" font-size="10.5" fill="#4a3220">${cor}</text>`,
    );
  });
  partes.push(
    `<text x="48" y="436" font-size="12" fill="#7a5c3d">ARA 805 · Pixel Art — gráfico gerado pelo próprio código (comando grafico).</text>`,
    `</svg>`,
  );
  return partes.join("\n") + "\n";
}
