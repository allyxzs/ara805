// main.ts — CLI do ARA 805 Pixel Art (TypeScript, Node 22+ type
// stripping, zero dependências).
//
//   bin/ara805 demo                    navezinha + animação + tile (determinístico)
//   bin/ara805 grafico [arquivo]       sprite ampliado com grade em SVG
//   bin/ara805 serve [--porta 8050]    bastidor web em 127.0.0.1:8050
//   bin/ara805 exportar [svg|ppm|css] [arquivo]
//   bin/ara805 animar [arquivo]        folha de sprites (4 frames) em SVG
//   bin/ara805 paletas                 paletas clássicas embutidas

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";
import {
  exportarSVG, exportarPPM, exportarCSS, PALETAS_CLASSICAS, ErroPixel,
} from "./pixel.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 805 · Pixel Art ${VERSAO}
Ponto a ponto, sem sair do bastidor.

Sprites, tiles e animações em pixel art com estilo consistente,
100% local (TypeScript no Node 22+, zero dependências): grade +
paleta indexada, espelhar/rotacionar/contorno automático/flood
fill/dithering Bayer, exportação SVG (run-length), PPM e CSS
box-shadow, folha de sprites e tiles contínuos (seamless).

Uso:
  ./bin/ara805 demo                    demonstração determinística
  ./bin/ara805 grafico [arquivo]       SVG ampliado com grade
                                       (padrão: imprime; use assets/grafico.svg)
  ./bin/ara805 exportar svg nave.svg   exporta a navezinha da demo
  ./bin/ara805 exportar ppm            PPM P3 no terminal
  ./bin/ara805 exportar css            CSS box-shadow no terminal
  ./bin/ara805 animar folha.svg        folha de sprites (4 frames)
  ./bin/ara805 paletas                 Game Boy, PICO-8, CGA, Resurrect 64
  ./bin/ara805 serve                   bastidor web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara805 help                    esta ajuda
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
      case "ajuda":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "versao":
        console.log(`ara805-pixel-art ${VERSAO}`);
        return 0;
      case "demo":
        process.stdout.write(relatorioDemo());
        return 0;
      case "grafico": {
        const svg = gerarGrafico();
        if (args[0]) {
          writeFileSync(args[0], svg);
          console.log(`gráfico gravado em ${args[0]}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "exportar": {
        const formato = (args[0] ?? "svg").toLowerCase();
        const { sprite } = executarDemo();
        let conteudo: string;
        if (formato === "svg") conteudo = exportarSVG(sprite);
        else if (formato === "ppm") conteudo = exportarPPM(sprite);
        else if (formato === "css") conteudo = exportarCSS(sprite);
        else throw new ErroPixel(`formato desconhecido ${JSON.stringify(formato)}: use svg, ppm ou css`);
        if (args[1]) {
          writeFileSync(args[1], conteudo);
          console.log(`${sprite.nome}.${formato} gravado em ${args[1]} (${Buffer.byteLength(conteudo)} bytes)`);
        } else {
          process.stdout.write(conteudo);
        }
        return 0;
      }
      case "animar": {
        const d = executarDemo();
        if (args[0]) {
          writeFileSync(args[0], d.folhaSVG);
          console.log(
            `folha de sprites gravada em ${args[0]}: ${d.frames.length} frames ` +
            `${d.sprite.largura}×${d.sprite.altura}, ${Buffer.byteLength(d.folhaSVG)} bytes`,
          );
        } else {
          process.stdout.write(d.folhaSVG);
        }
        return 0;
      }
      case "paletas":
        for (const p of PALETAS_CLASSICAS) {
          console.log(`${p.nome} — ${p.origem} (${p.cores.length} cores)`);
          console.log(`  ${p.cores.join(" ")}`);
        }
        return 0;
      case "serve":
      case "servir": {
        const portaTxt = opcao(args, "--porta") ?? args.find((a) => /^\d+$/.test(a));
        const porta = portaTxt ? Number(portaTxt) : PORTA_PADRAO;
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroPixel(`porta inválida: ${portaTxt}`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n`);
        console.error(AJUDA);
        return 2;
    }
  } catch (e) {
    console.error("erro:", e instanceof Error ? e.message : e);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
