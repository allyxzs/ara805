<p align="center">
  <img src="assets/logo.svg" width="150" alt="Bastidor de bordado de madeira com a navezinha em ponto-cruz e parafuso de latão">
</p>

<h1 align="center">ARA 805 — Pixel Art</h1>

<p align="center"><em>Ponto a ponto, sem sair do bastidor.</em></p>

<p align="center">
  <img src="assets/demo.gif" width="820" alt="A navezinha bordada balança no bastidor e a chama pulsa, como nos 4 frames da animação">
</p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Bastidor de bordado com a navezinha 16 por 16 em ponto-cruz, meadas da paleta e a tira de 4 frames">
</p>

O **Pixel Art** é um ateliê local de **sprites, tiles e animações em
pixel art com estilo consistente**: modelo de **grade + paleta
indexada**, operações clássicas (espelhar, rotacionar, **contorno
automático**, flood fill, **dithering Bayer**), exportação de verdade
(**SVG** com run-length, **PPM** P3, **CSS box-shadow**), **folha de
sprites** com frames de animação, **tiles com verificação de bordas
contínuas (seamless)** e **paletas clássicas** embutidas. Tudo **100% na
sua máquina** — a interface é um **bastidor de bordado ponto-cruz**:
aro de madeira com parafuso de latão, tecido xadrez, meadas de linha
coloridas e a agulha espetada no tecido.

É o agente **805** da família ARA (8xx Criação & Mídia): TypeScript no
Node 22+ (type stripping nativo), **zero dependências**, sem build,
determinístico — a demo imprime os mesmos valores em qualquer clone.

## A demonstração no bastidor

`./bin/ara805 demo` borda a **navezinha** e imprime sempre os mesmos
valores:

| Medida | Valor conferido |
|---|---|
| Sprite | navezinha **16×16**, **98 pixels opacos** (38,3% da grade), 5 cores + transparente |
| Contorno automático `#1D2B53` | **34 pixels pintados** → 132 opacos (51,6%), 6 cores |
| Paleta | `#29ADFF` `#FFEC27` `#FF004D` `#5F574F` `#FFA300` `#1D2B53` |
| Animação | **4 frames** (balanço vertical + chama pulsando); folha de sprites SVG de **16.202 bytes** (768×192 a 12px/pixel) |
| Tile tecido 8×8 | bordas **contínuas (seamless)** — repete sem costura |
| Dithering Bayer 4×4 | degradê 32×12 nos 4 verdes do Game Boy (`#0F380F #306230 #8BAC0F #9BBC0F`) |
| Exportações da navezinha | SVG (run-length) **4.191 bytes** · PPM P3 **3.097 bytes** · CSS box-shadow **3.816 bytes** |
| Paletas clássicas | Game Boy (4) · PICO-8 (16) · CGA (16) · Resurrect 64 recorte (16) |

A navezinha em texto mora em [`exemplo/navezinha.txt`](exemplo/navezinha.txt)
e o tile em [`exemplo/tile-tecido.txt`](exemplo/tile-tecido.txt) — são os
mesmos desenhos que a demo e os testes usam.

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Navezinha ampliada sobre a grade do tecido, com os 4 frames da animação e as meadas da paleta">
</p>

## Como rodar

Pré-requisito: Node 22.18+ (type stripping nativo; nada para instalar).

```sh
./bin/ara805 demo                    # demonstração determinística
./bin/ara805 grafico assets/grafico.svg
./bin/ara805 exportar svg nave.svg   # SVG com run-length, nítido em qualquer tamanho
./bin/ara805 exportar ppm            # PPM P3 no terminal
./bin/ara805 exportar css            # CSS box-shadow: 1 elemento pinta o sprite
./bin/ara805 animar folha.svg        # folha de sprites (4 frames lado a lado)
./bin/ara805 paletas                 # Game Boy, PICO-8, CGA, Resurrect 64
./bin/ara805 serve                   # bastidor web em http://127.0.0.1:8050
./bin/ara805 help                    # ajuda completa
```

Também dá para usar o `Makefile`: `make demo`, `make serve`,
`make test`, `make check`, `make assets`.

### O núcleo, operação por operação

- **Modelo** (`src/pixel.ts`): `Sprite` = largura, altura, paleta
  indexada (índice 0 = transparente) e grade de índices — o formato
  clássico dos consoles, que mantém o estilo consistente porque toda
  cor vem da mesma paleta curta.
- **Espelhar / rotacionar 90°**: transformações exatas da grade
  (4 giros voltam ao original, conferido em teste).
- **Contorno automático**: todo pixel transparente vizinho (4 direções)
  de um pixel opaco ganha a cor de contorno — na navezinha são 34
  pixels que fazem o sprite "saltar" do fundo.
- **Flood fill**: o balde de tinta, com contagem de pixels pintados.
- **Dithering Bayer 4×4**: limiares ordenados que fingem tons
  intermediários — o degradê da demo usa só os 4 verdes do Game Boy.
- **Exportadores**: SVG com um `<rect>` por corrida horizontal da mesma
  cor (run-length) e `shape-rendering="crispEdges"`; PPM P3 em texto;
  CSS `box-shadow` (um elemento de 1 pixel pinta o sprite inteiro).
- **Folha de sprites**: frames lado a lado num SVG só, com grade por
  frame — pronta para animar em jogo ou página.
- **Tiles seamless**: um tile é contínuo quando a coluna da esquerda
  combina com a da direita e o topo com a base; a verificação conta os
  desencontros de borda em vez de só dizer sim/não.

## O bastidor web

`./bin/ara805 serve` abre o bastidor em **http://127.0.0.1:8050** — só
nesta máquina, nunca na rede. A interface é o objeto físico: **aro de
madeira** com **parafuso de latão**, **tecido xadrez** esticado, a
**grade editável** no centro (cada ponto bordado mostra o × do
ponto-cruz), **meadas de linha** penduradas ao lado (clique para enfiar
na agulha; a meada xadrez desmancha pontos), **agulha com linha
vermelha** espetada no tecido e a **caixa de costura** com as
ferramentas: espelhar, rotacionar, contorno automático, animar (os 4
frames aparecem em tira e a navezinha voa no bastidor) e exportar
SVG/PPM/CSS. Tudo desenhado à mão em CSS, fontes do sistema, zero CDN —
funciona offline.

### API JSON

| Rota | Método | O que faz |
|---|---|---|
| `/` | GET | o bastidor (HTML) |
| `/api/health` (ou `/api/saude`) | GET | `{"status":"ok", ...}` |
| `/api/demo` | GET | sprite, frames, tile e medidas da demo |
| `/api/paletas` | GET | as 4 paletas clássicas |
| `/api/operacao` | POST | `{"operacao":"espelhar\|rotacionar\|contorno\|preencher\|verificar-tile\|exportar", "sprite": {...}, ...}` |

Respostas: `200` sucesso, `400` sprite/operação/formato inválido,
`404` rota desconhecida, `405` método errado. Toda resposta leva
`Cache-Control: no-store` e o servidor **não registra requisições**.

```sh
curl -s http://127.0.0.1:8050/api/demo | head -c 300
```

## Como funciona por dentro

- `src/pixel.ts` — núcleo puro (modelo, operações, exportadores,
  folha, tile, paletas), sem I/O.
- `src/demo.ts` — a navezinha, a animação, o tile e o dithering da
  demo, determinísticos.
- `src/grafico.ts` — `assets/grafico.svg` gerado pelo **próprio
  código**: sprite ampliado com grade, tira de frames e meadas.
- `src/servidor.ts` + `src/pagina.ts` — servidor local e o bastidor.
- `tools/make_assets.py` (PIL) desenha `print.png`/`demo.gif` a partir
  da saída real (`exportar ppm` + números da demo).

## Testes

```sh
make test    # node --test tests/*.test.ts (23 testes)
make check   # testes + grafico confere byte a byte + demo
```

Os testes cobrem o modelo e a paleta indexada, espelhar/rotacionar,
contorno (só vizinhos ortogonais), flood fill com contagem, dithering
Bayer (matriz e tons), os três exportadores (run-length conferido por
contagem de `<rect>`), folha de sprites, deslocamento com recorte,
tile seamless com e sem costura, paletas clássicas, a demo
determinística com os valores da tabela acima, o gráfico e o servidor
(saúde, demo, página sem CDN, operações via API e erros 400/404/405).

## Privacidade

Local e privado por construção: sem rede externa, sem CDN, sem conta,
sem telemetria. Nenhum ponto sai desta máquina — o servidor escuta só
em `127.0.0.1:8050`.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [`LICENSE`](LICENSE).
