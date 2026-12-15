// servidor.ts — servidor local do bastidor (só 127.0.0.1:8050).
// GET / UI · GET /api/health · GET /api/demo · GET /api/paletas
// POST /api/operacao {operacao, sprite, ...} → sprite/conteúdo.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHTML } from "./pagina.ts";
import {
  type Sprite, validarSprite, espelharHorizontal, espelharVertical,
  rotacionar90, contorno, floodFill, exportarSVG, exportarPPM,
  exportarCSS, verificarTile, ErroPixel, PALETAS_CLASSICAS,
} from "./pixel.ts";

export const PORTA_PADRAO = 8050;

function responderJSON(res: ServerResponse, status: number, dados: unknown): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(dados));
}

function lerCorpo(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const partes: Buffer[] = [];
    let total = 0;
    req.on("data", (pedaco: Buffer) => {
      total += pedaco.length;
      if (total > 262144) reject(new ErroPixel("corpo grande demais (máx. 256 KB)"));
      else partes.push(pedaco);
    });
    req.on("end", () => resolve(Buffer.concat(partes).toString("utf8")));
    req.on("error", reject);
  });
}

export function criarServidor(): Server {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    try {
      if (url.pathname === "/") {
        if (req.method !== "GET") return responderJSON(res, 405, { erro: "método não permitido" });
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        });
        return res.end(paginaHTML());
      }
      if (url.pathname === "/api/health" || url.pathname === "/api/saude") {
        return responderJSON(res, 200, {
          status: "ok", agente: "ara805-pixel-art", versao: "1.0.0", porta: PORTA_PADRAO,
        });
      }
      if (url.pathname === "/api/demo") {
        if (req.method !== "GET") return responderJSON(res, 405, { erro: "método não permitido" });
        const d = executarDemo();
        return responderJSON(res, 200, {
          sprite: d.sprite,
          contornoPintados: d.contornoPintados,
          frames: d.frames,
          tile: d.tile,
          tileContinuo: d.tileContinuo,
          exportacoes: d.exportacoes,
        });
      }
      if (url.pathname === "/api/paletas") {
        if (req.method !== "GET") return responderJSON(res, 405, { erro: "método não permitido" });
        return responderJSON(res, 200, { paletas: PALETAS_CLASSICAS });
      }
      if (url.pathname === "/api/operacao") {
        if (req.method !== "POST") {
          return responderJSON(res, 405, { erro: "use POST com {operacao, sprite}" });
        }
        let pedido: Record<string, unknown>;
        try {
          pedido = JSON.parse(await lerCorpo(req)) as Record<string, unknown>;
        } catch {
          return responderJSON(res, 400, { erro: "JSON inválido: envie {operacao, sprite}" });
        }
        const sprite = validarSprite(pedido.sprite as Sprite);
        switch (pedido.operacao) {
          case "espelhar":
            return responderJSON(res, 200, { sprite: espelharHorizontal(sprite) });
          case "espelhar-vertical":
            return responderJSON(res, 200, { sprite: espelharVertical(sprite) });
          case "rotacionar":
            return responderJSON(res, 200, { sprite: rotacionar90(sprite) });
          case "contorno": {
            const cor = typeof pedido.cor === "string" ? pedido.cor : "#1D2B53";
            if (!/^#[0-9a-fA-F]{6}$/.test(cor)) {
              return responderJSON(res, 400, { erro: "cor do contorno precisa ser #RRGGBB" });
            }
            const r = contorno(sprite, cor);
            return responderJSON(res, 200, { sprite: r.sprite, pintados: r.pintados });
          }
          case "preencher": {
            const r = floodFill(
              sprite, Number(pedido.x), Number(pedido.y), Number(pedido.indice),
            );
            return responderJSON(res, 200, { sprite: r.sprite, pintados: r.pintados });
          }
          case "verificar-tile":
            return responderJSON(res, 200, { tile: verificarTile(sprite) });
          case "exportar": {
            const formato = String(pedido.formato ?? "svg");
            if (formato === "svg") return responderJSON(res, 200, { formato, conteudo: exportarSVG(sprite) });
            if (formato === "ppm") return responderJSON(res, 200, { formato, conteudo: exportarPPM(sprite) });
            if (formato === "css") return responderJSON(res, 200, { formato, conteudo: exportarCSS(sprite) });
            return responderJSON(res, 400, { erro: "formato desconhecido: use svg, ppm ou css" });
          }
          default:
            return responderJSON(res, 400, {
              erro: "operação desconhecida: espelhar, espelhar-vertical, rotacionar, contorno, preencher, verificar-tile, exportar",
            });
        }
      }
      return responderJSON(res, 404, { erro: "rota desconhecida" });
    } catch (e) {
      if (e instanceof ErroPixel) return responderJSON(res, 400, { erro: e.message });
      return responderJSON(res, 500, { erro: "erro interno do bastidor" });
    }
  });
}

export function servir(porta = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 805 · bastidor de bordado em http://127.0.0.1:${porta} (só local, Ctrl+C para sair)`);
  });
  return servidor;
}
