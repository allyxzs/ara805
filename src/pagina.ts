// pagina.ts — o BASTIDOR DE BORDADO ponto-cruz: aro de madeira com
// parafuso de latão, tecido xadrez esticado, meadas de linha coloridas
// penduradas ao lado e a agulha espetada no tecido. A grade é um
// editor clicável de verdade: escolha a meada, clique nos pontos,
// espelhe, contorne, anime e exporte — tudo local, sem CDN.

export function paginaHTML(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 805 · Pixel Art — bastidor de bordado</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; color: #4a3220;
    font-family: Georgia, "Times New Roman", serif;
    background:
      repeating-linear-gradient(0deg, rgba(122,92,61,.10) 0 26px, transparent 26px 52px),
      repeating-linear-gradient(90deg, rgba(122,92,61,.10) 0 26px, transparent 26px 52px),
      #e8dcc0;
    padding: 22px 16px 36px;
  }
  header { text-align: center; margin-bottom: 8px; }
  header h1 { margin: 0; font-size: 33px; text-shadow: 0 1px 0 #fdf8ec; }
  header p { margin: 4px 0 0; font-style: italic; color: #7a5c3d; }
  .costura { display: flex; gap: 34px; justify-content: center; align-items: flex-start; flex-wrap: wrap; max-width: 1160px; margin: 14px auto 0; }
  /* o bastidor: aro de madeira, parafuso, tecido */
  .bastidor { position: relative; width: 520px; max-width: 94vw; aspect-ratio: 1; }
  .aro {
    position: absolute; inset: 0; border-radius: 50%;
    background: radial-gradient(circle, transparent 61%, #b98a56 62%, #96683a 74%, #7c5228 82%, #96683a 90%, #6e4822 100%);
    box-shadow: 0 18px 34px rgba(74,50,32,.45), inset 0 0 0 3px rgba(74,50,32,.35);
  }
  .parafuso {
    position: absolute; top: -26px; left: 50%; transform: translateX(-50%);
    width: 74px; height: 40px; text-align: center; z-index: 3;
  }
  .parafuso i {
    display: block; width: 34px; height: 34px; margin: 0 auto; border-radius: 50%;
    background: radial-gradient(circle at 38% 34%, #f0d48a, #b8912f 65%, #8a6a1d);
    border: 2px solid #6e5514; box-shadow: 0 3px 7px rgba(74,50,32,.4);
  }
  .parafuso b { display: block; width: 8px; height: 16px; margin: -4px auto 0; background: #8a6a1d; border-radius: 3px; }
  .tecido {
    position: absolute; inset: 9.5%; border-radius: 50%; overflow: hidden;
    background:
      repeating-linear-gradient(0deg, rgba(169,124,80,.20) 0 13px, transparent 13px 26px),
      repeating-linear-gradient(90deg, rgba(169,124,80,.20) 0 13px, transparent 13px 26px),
      #f7efdb;
    box-shadow: inset 0 0 34px rgba(122,92,61,.35);
    display: flex; align-items: center; justify-content: center;
  }
  #grade {
    display: grid; gap: 1px; padding: 7px;
    background: rgba(253,248,236,.75); border: 1.5px dashed #a97c50;
    box-shadow: 0 4px 14px rgba(74,50,32,.25);
  }
  #grade button {
    width: 19px; height: 19px; padding: 0; cursor: pointer; position: relative;
    border: 1px solid rgba(169,124,80,.45); background: transparent;
  }
  #grade button:hover { outline: 2px solid #b33831; outline-offset: -1px; z-index: 1; }
  #grade button.ponto::after {
    content: "×"; position: absolute; inset: 0; display: flex;
    align-items: center; justify-content: center;
    font-size: 17px; font-weight: bold; color: rgba(0,0,0,.28); line-height: 1;
  }
  .agulha {
    position: absolute; right: 6%; bottom: 13%; width: 150px; height: 5px; z-index: 4;
    background: linear-gradient(90deg, #d7dde3, #8b98a3); border-radius: 3px;
    transform: rotate(-32deg); box-shadow: 2px 4px 7px rgba(74,50,32,.4);
  }
  .agulha::before {
    content: ""; position: absolute; right: 5px; top: -3.5px; width: 20px; height: 9px;
    border: 2.5px solid #8b98a3; border-radius: 50%;
  }
  .agulha::after {
    content: ""; position: absolute; right: -34px; top: -16px; width: 52px; height: 34px;
    border: 3px solid #b33831; border-color: #b33831 transparent transparent #b33831;
    border-radius: 50%; transform: rotate(24deg);
  }
  /* coluna das meadas e ferramentas */
  .caixa { width: 400px; max-width: 94vw; }
  .meadas { display: flex; flex-wrap: wrap; gap: 12px 10px; justify-content: center; margin-bottom: 16px; }
  .meada { width: 62px; text-align: center; cursor: pointer; background: none; border: none; font: inherit; padding: 0; }
  .meada i {
    display: block; height: 86px; border-radius: 12px 12px 16px 16px; position: relative;
    border: 2px solid rgba(74,50,32,.55);
    box-shadow: inset -7px 0 0 rgba(0,0,0,.16), inset 5px 0 0 rgba(255,255,255,.22), 0 6px 12px rgba(74,50,32,.3);
  }
  .meada i::before {
    content: ""; position: absolute; left: 7px; right: 7px; top: 15px; height: 17px;
    background: #e9dcbc; border: 1.5px solid rgba(74,50,32,.5); border-radius: 3px;
  }
  .meada i::after {
    content: ""; position: absolute; left: 3px; right: 3px; bottom: 4px; height: 20px;
    background: repeating-linear-gradient(90deg, rgba(0,0,0,.20) 0 2px, transparent 2px 6px);
    border-radius: 0 0 12px 12px;
  }
  .meada span { display: block; margin-top: 4px; font-family: monospace; font-size: 10.5px; color: #7a5c3d; }
  .meada.ativa i { outline: 3px solid #b33831; outline-offset: 2px; transform: translateY(-4px); }
  .meada.apagar i { background: repeating-conic-gradient(#fdf8ec 0 25%, #d9c9a3 0 50%) 0 0/14px 14px; }
  .ferramentas {
    background: #fdf6e3; border: 1.5px dashed #a97c50; border-radius: 6px;
    padding: 15px 18px 17px; box-shadow: 0 10px 22px rgba(74,50,32,.3);
  }
  .ferramentas h3 { margin: 0 0 10px; font-size: 17px; letter-spacing: .05em; }
  .botoes { display: flex; flex-wrap: wrap; gap: 8px; }
  .botoes button {
    flex: 1 1 30%; padding: 9px 6px; font: inherit; font-size: 14px; cursor: pointer;
    background: #f3ead6; color: #4a3220; border: 1.5px solid #a97c50; border-radius: 20px;
    box-shadow: 0 3px 0 #a97c50;
  }
  .botoes button:active { transform: translateY(3px); box-shadow: none; }
  #recado { min-height: 1.35em; margin: 11px 0 0; font-style: italic; color: #7a5c3d; font-size: 14.5px; }
  .quadros { display: flex; gap: 10px; justify-content: center; margin-top: 14px; }
  .quadros figure { margin: 0; text-align: center; }
  .quadros canvas {
    width: 76px; height: 76px; image-rendering: pixelated;
    background: #fdf8ec; border: 1.5px solid #a97c50;
  }
  .quadros figcaption { font-size: 11.5px; color: #7a5c3d; font-family: monospace; }
  footer { text-align: center; margin-top: 26px; color: #7a5c3d; font-size: 13px; font-style: italic; }
</style>
</head>
<body>
<header>
  <h1>ARA 805 · Pixel Art</h1>
  <p>bastidor de bordado ponto-cruz — sprites, tiles e animações com estilo consistente</p>
</header>
<main class="costura">
  <section class="bastidor" aria-label="Bastidor com o sprite bordado">
    <div class="parafuso"><i></i><b></b></div>
    <div class="aro"></div>
    <div class="tecido"><div id="grade" role="grid" aria-label="Grade editável do sprite"></div></div>
    <div class="agulha" aria-hidden="true"></div>
  </section>
  <section class="caixa">
    <div class="meadas" id="meadas" aria-label="Meadas de linha (paleta)"></div>
    <div class="ferramentas">
      <h3>caixa de costura</h3>
      <div class="botoes">
        <button id="espelhar" type="button">espelhar ↔</button>
        <button id="rotacionar" type="button">rotacionar 90°</button>
        <button id="contornar" type="button">contorno auto</button>
        <button id="animar" type="button">animar ▶</button>
        <button id="exportar-svg" type="button">exportar SVG</button>
        <button id="exportar-ppm" type="button">exportar PPM</button>
        <button id="exportar-css" type="button">exportar CSS</button>
        <button id="restaurar" type="button">recomeçar bordado</button>
      </div>
      <p id="recado">escolha uma meada e clique nos pontos do tecido…</p>
      <div class="quadros" id="quadros"></div>
    </div>
  </section>
</main>
<footer>ferramenta local e privada — nenhum ponto sai desta máquina · porta 8050</footer>
<script>
"use strict";
const $ = id => document.getElementById(id);
let sprite = null;      // {nome,largura,altura,paleta,pixels}
let meadaAtiva = 1;     // índice na paleta (0 = apagar/transparente)
let temporizador = null;

function recado(txt) { $("recado").textContent = txt; }
function desenharGrade() {
  const grade = $("grade");
  grade.style.gridTemplateColumns = "repeat(" + sprite.largura + ", 19px)";
  grade.innerHTML = "";
  sprite.pixels.forEach((linha, y) => linha.forEach((idx, x) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "gridcell");
    b.title = "(" + x + "," + y + ")";
    if (idx !== 0) { b.style.background = sprite.paleta[idx]; b.className = "ponto"; }
    b.addEventListener("click", () => {
      sprite.pixels[y][x] = meadaAtiva;
      desenharGrade();
      recado(meadaAtiva === 0 ? "ponto desmanchado em (" + x + "," + y + ")."
        : "ponto " + sprite.paleta[meadaAtiva] + " bordado em (" + x + "," + y + ").");
    });
    grade.appendChild(b);
  }));
}
function desenharMeadas() {
  const caixa = $("meadas");
  caixa.innerHTML = "";
  sprite.paleta.forEach((cor, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "meada" + (i === meadaAtiva ? " ativa" : "") + (i === 0 ? " apagar" : "");
    b.innerHTML = "<i" + (i === 0 ? "" : " style='background:" + cor + "'") + "></i><span>" +
      (i === 0 ? "desmanchar" : cor) + "</span>";
    b.addEventListener("click", () => {
      meadaAtiva = i; desenharMeadas();
      recado(i === 0 ? "meada de desmanchar na agulha." : "linha " + cor + " enfiada na agulha.");
    });
    caixa.appendChild(b);
  });
}
function mostrar(s) { sprite = s; if (meadaAtiva >= s.paleta.length) meadaAtiva = 1; desenharGrade(); desenharMeadas(); }
async function operacao(op, extra) {
  try {
    const r = await fetch("/api/operacao", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ operacao: op, sprite: sprite }, extra || {}))
    });
    const dados = await r.json();
    if (!r.ok) throw new Error(dados.erro || "a agulha quebrou");
    return dados;
  } catch (e) { recado(e.message); return null; }
}
$("espelhar").addEventListener("click", async () => {
  const d = await operacao("espelhar"); if (d) { mostrar(d.sprite); recado("bordado espelhado na horizontal."); }
});
$("rotacionar").addEventListener("click", async () => {
  const d = await operacao("rotacionar"); if (d) { mostrar(d.sprite); recado("bastidor girado 90° — agora " + d.sprite.largura + "×" + d.sprite.altura + "."); }
});
$("contornar").addEventListener("click", async () => {
  const d = await operacao("contorno", { cor: "#1D2B53" });
  if (d) { mostrar(d.sprite); recado("contorno automático: " + d.pintados + " pontos novos em volta do desenho."); }
});
$("restaurar").addEventListener("click", () => carregarDemo());
function baixar(nome, conteudo, tipo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function exportar(formato) {
  const d = await operacao("exportar", { formato: formato });
  if (!d) return;
  const ext = formato === "css" ? "css" : formato;
  baixar(sprite.nome + "." + ext, d.conteudo, "text/plain");
  recado("exportado " + sprite.nome + "." + ext + " (" + d.conteudo.length + " caracteres).");
}
$("exportar-svg").addEventListener("click", () => exportar("svg"));
$("exportar-ppm").addEventListener("click", () => exportar("ppm"));
$("exportar-css").addEventListener("click", () => exportar("css"));
$("animar").addEventListener("click", async () => {
  if (temporizador) { clearInterval(temporizador); temporizador = null; $("animar").textContent = "animar ▶"; return; }
  const r = await fetch("/api/demo");
  const demo = await r.json();
  const caixa = $("quadros");
  caixa.innerHTML = "";
  demo.frames.forEach((frame, i) => {
    const fig = document.createElement("figure");
    const cv = document.createElement("canvas");
    cv.width = frame.largura; cv.height = frame.altura;
    const ctx = cv.getContext("2d");
    frame.pixels.forEach((linha, y) => linha.forEach((idx, x) => {
      if (idx !== 0) { ctx.fillStyle = frame.paleta[idx]; ctx.fillRect(x, y, 1, 1); }
    }));
    fig.appendChild(cv);
    const cap = document.createElement("figcaption");
    cap.textContent = "frame " + (i + 1);
    fig.appendChild(cap);
    caixa.appendChild(fig);
  });
  let passo = 0;
  $("animar").textContent = "parar ■";
  recado("animação da navezinha: balanço + chama pulsando (4 frames).");
  temporizador = setInterval(() => {
    mostrar(JSON.parse(JSON.stringify(demo.frames[passo % demo.frames.length])));
    passo++;
  }, 260);
});
async function carregarDemo() {
  try {
    const r = await fetch("/api/demo");
    const demo = await r.json();
    mostrar(demo.sprite);
    recado("navezinha " + demo.sprite.largura + "×" + demo.sprite.altura +
      " no bastidor — contorno de " + demo.contornoPintados + " pontos já bordado.");
  } catch (e) { recado("não consegui pegar o bastidor da demo."); }
}
carregarDemo();
</script>
</body>
</html>`;
}
