#!/usr/bin/env bash
# Gera os ícones do app de Mac e do Windows em desktop/assets/, a partir do sapo do Bora.Bot
# (~/Sites/personal-team/agentic-platform/mobile/marca/sapo-mestre.png, 1254x1254, fundo preto), com os nomes e
# tamanhos que o apps/desktop do agentes.chat embute (src-tauri/src/app_icon.rs e tray.rs, include_bytes!) e que o
# scripts/icons.ts do upstream desenha em pixel. O aplicar.sh copia estes por cima dos do icons.ts. Os PNG gerados
# ficam versionados; rode de novo só quando a arte mudar. Precisa de ImageMagick 7 (`magick`).
# Saída determinística: PNG sem chunks de data/hora, BMP sem metadados.
#
#   desktop/gerar-icones.sh [caminho/do/sapo-mestre.png]
#
# app-icons/<id>.png (512, a forma do macOS com margem transparente e sombra, como o macLayers do upstream): o Dock
# enquanto o app roda, quando a pessoa escolhe o ícone no site (Configurações › Conta › Este aparelho).
# app-icons/<id>-tile.png (256, quadrado arredondado): o ícone das janelas no Windows e no Linux.
# tray/<estado>.png (36x36 = 18 pt @2x, preto com alfa): imagens template do tray do Mac; o macOS tinge pelo alfa.
# icone-windows-1024.png: o mestre do .ico (executável e instalador do Windows): o sapo no preto, como o ícone do .app,
# em quadrado arredondado sem margem (a forma do -tile).
# instalador/{side,side-done,header}.bmp: as figuras do instalador NSIS, nos tamanhos do scripts/installer-art.ts do
# upstream (que desenha o agente em pixel e a palavra agentes.chat): side 328x628 (boas-vindas, à noite), side-done
# 328x628 (fim, de dia), header 300x114 (o céu entrando pela direita, o sapo nele). BMP 24 bits.
set -euo pipefail

DESKTOP_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null && pwd -P)
MESTRE=${1:-$HOME/Sites/personal-team/agentic-platform/mobile/marca/sapo-mestre.png}
SAIDA="$DESKTOP_DIR/assets"
CEU_ALTO="#8cc3ff"
CEU_BAIXO="#e3eefd"
NOITE_ALTO="#0b0d11"
NOITE_BAIXO="#11253f"

command -v magick >/dev/null || { echo "gerar-icones.sh: FAIL: falta magick (ImageMagick 7)" >&2; exit 1; }
[[ -f "$MESTRE" ]] || { echo "gerar-icones.sh: FAIL: sem o sapo em $MESTRE" >&2; exit 1; }

# Intermediários no scratch descartável (o disk-sweep limpa ~/Sites/temp-files).
TMP="$HOME/Sites/temp-files/$(date +%Y%m%d-%H%M%S)-gerar-icones-desktop-$$"
mkdir -p "$TMP" "$SAIDA/app-icons" "$SAIDA/tray" "$SAIDA/instalador"
touch "$TMP/.descartavel"

png() { # png <saida> <entrada e operações...>: PNG32 sem data/hora (mesmos bytes a cada execução)
  local saida=$1
  shift
  magick "$@" -strip -define png:exclude-chunks=date,time "PNG32:$saida"
}

bmp() { # bmp <saida> <entrada e operações...>: BMP 24 bits, o que o NSIS lê
  local saida=$1
  shift
  magick "$@" -alpha off -type TrueColor -strip "BMP3:$saida"
}

# Máscaras e cenas iguais às de marca/gerar-icones.sh (os ícones do web): verde = corpo; mascara = o sapo inteiro;
# olhos = o que não é verde dentro dele.
magick "$MESTRE" -alpha off -fx 'g-max(r,b)>0.06 ? 1 : 0' -colorspace gray "$TMP/verde.png"
magick "$TMP/verde.png" -fill red -draw 'color 0,0 floodfill' -fx 'r>0.5 && g<0.5 ? 0 : 1' \
  -alpha off -colorspace gray "$TMP/mascara.png"
magick "$TMP/mascara.png" "$TMP/verde.png" -compose minus_src -composite -alpha off \
  -morphology Open Disk:8 -colorspace gray "$TMP/olhos.png"
magick "$MESTRE" -alpha off "$TMP/mascara.png" -compose copy_opacity -composite "PNG32:$TMP/sapo.png"
magick -size 1254x1254 "gradient:$CEU_ALTO-$CEU_BAIXO" "$TMP/ceu.png"
magick -size 1254x1254 "gradient:$NOITE_ALTO-$NOITE_BAIXO" "$TMP/noite.png"
magick "$TMP/noite.png" -fill '#f3e7b0' -draw 'circle 1000,250 1000,370' \
  -fill "$NOITE_ALTO" -draw 'circle 1050,215 1050,325' "$TMP/lua.png"
sobre() { # sobre <fundo> <saida> [escala% deslocamento rotação]: o sapo na base do quadro
  local escala=${3:-100} deslocamento=${4:-+0+0} rotacao=${5:-0}
  magick "$1" \( "$TMP/sapo.png" -background none -rotate "$rotacao" -resize "$escala%" \) \
    -gravity south -geometry "$deslocamento" -compose over -composite -alpha off "$2"
}
sobre "$TMP/ceu.png" "$TMP/sky.png"
sobre "$TMP/noite.png" "$TMP/night.png"
sobre "$TMP/lua.png" "$TMP/moon.png" 82
sobre "$TMP/ceu.png" "$TMP/peekSky.png" 150 +260-260 -14
sobre "$TMP/noite.png" "$TMP/peekNight.png" 150 +260-260 -14

# Ícones escolhíveis. Dock: a grade da Apple, como o macLayers do upstream (superelipse n=5 de 824 em 1024, a 100 da
# borda, sombra de 30% 10 px abaixo). Janela: quadrado arredondado de canto 225/1024, sem margem.
magick -size 2048x2048 xc:black \
  -fx 'pow(pow(abs((i-1023.5)/824),5)+pow(abs((j-1023.5)/824),5),0.2)<=1 ? 1 : 0' \
  -resize 1024x1024 -colorspace gray "$TMP/mac.png"
magick "$TMP/mac.png" -background black -gravity center -extent 1024x1044 -gravity south \
  -crop 1024x1024+0+0 +repage -blur 0x12 -evaluate multiply 0.3 "$TMP/sombra.png"
magick -size 2048x2048 xc:black -fill white -draw 'roundrectangle 0,0 2047,2047 450,450' \
  -resize 1024x1024 -colorspace gray "$TMP/tile.png"
for id in night moon sky peekNight peekSky; do
  png "$SAIDA/app-icons/$id.png" \
    \( -size 1024x1024 xc:black "$TMP/sombra.png" -compose copy_opacity -composite \) \
    \( "$TMP/$id.png" -resize 824x824 -compose over -background black -gravity center -extent 1024x1024 \
    "$TMP/mac.png" -compose copy_opacity -composite \) \
    -compose over -composite -resize 512x512
  png "$SAIDA/app-icons/$id-tile.png" "$TMP/$id.png" -resize 1024x1024 "$TMP/tile.png" \
    -compose copy_opacity -composite -resize 256x256
done

# Tray: a cabeça do sapo (de y=463 do mestre, onde começam os olhos, até 700 px abaixo), olhos vazados. working:
# olhos deslocados; paused: olhos em traço; offline: só o contorno, olhos cheios.
magick "$TMP/mascara.png" -crop 1254x700+0+463 +repage -colorspace gray "$TMP/m.png"
magick "$TMP/olhos.png" -crop 1254x700+0+463 +repage -colorspace gray "$TMP/o.png"
magick "$TMP/m.png" "$TMP/o.png" -compose minus_src -composite "$TMP/idle.png"
magick "$TMP/m.png" \( "$TMP/o.png" -background black -gravity center -extent 1254x700 -roll +45+0 \) \
  -compose minus_src -composite "$TMP/working.png"
magick "$TMP/o.png" \( -size 1254x700 xc:black -fill white -draw 'rectangle 0,170 1254,212' \) \
  -compose multiply -composite "$TMP/traco.png"
magick "$TMP/m.png" "$TMP/traco.png" -compose minus_src -composite "$TMP/paused.png"
magick "$TMP/m.png" -bordercolor black -border 60 \( +clone -morphology Erode Disk:42 \) \
  -compose minus_src -composite -shave 60x60 "$TMP/borda.png"
magick "$TMP/borda.png" "$TMP/o.png" -compose lighten -composite "$TMP/offline.png"
# Quadro de 36 desenhado a 32x (1152): o sapo com 34 de largura, a base em y=32 (onde termina o corpo do agente do
# upstream).
for estado in idle working paused offline; do
  magick -size 1152x1152 xc:black \( "$TMP/$estado.png" -resize 1088x \) -gravity south -geometry +0+128 \
    -compose over -composite "$TMP/q-$estado.png"
done
# Selos no canto de baixo à direita, nos lugares do upstream (scripts/icons.ts): update em (27,27), raio 7,2 com
# folga até 8,6, seta; attention no mesmo lugar, disco cheio com um "!" vazado (traço de 4,2 acima a 0,6 abaixo do
# centro, meia largura 1,2; ponto de raio 1,35 em 3,6 abaixo); browsing e needs em (28,28), folga 6,4 a 8, anel de
# 3,6 a 6,4 (browsing) ou ponto (needs).
# No update e no attention, a folga leva também o canto do quadro abaixo e à direita do centro: o pé do sapo sobrava
# ali como um ponto solto fora do círculo.
k=32
magick "$TMP/q-idle.png" -fill black -draw "circle $((27 * k)),$((27 * k)) $((27 * k)),$((27 * k - 275))" \
  -draw "rectangle $((27 * k)),$((27 * k)) 1151,1151" "$TMP/q-selo.png"
magick "$TMP/q-selo.png" -stroke white -strokewidth 74 -fill none \
  -draw "line $((27 * k)),$((27 * k - 128)) $((27 * k)),$((27 * k + 102))" \
  -draw "polyline $((27 * k - 96)),$((27 * k + 13)) $((27 * k)),$((27 * k + 109)) $((27 * k + 96)),$((27 * k + 13))" \
  "$TMP/q-update.png"
magick "$TMP/q-selo.png" -fill white -draw "circle $((27 * k)),$((27 * k)) $((27 * k)),$((27 * k - 230))" \
  -stroke black -strokewidth 77 -draw "line $((27 * k)),$((27 * k - 134)) $((27 * k)),$((27 * k + 19))" \
  -stroke none -fill black -draw "circle $((27 * k)),$((27 * k + 115)) $((27 * k)),$((27 * k + 72))" \
  "$TMP/q-attention.png"
magick "$TMP/q-idle.png" -fill black -draw "circle $((28 * k)),$((28 * k)) $((28 * k)),$((28 * k - 256))" \
  -fill white -draw "circle $((28 * k)),$((28 * k)) $((28 * k)),$((28 * k - 205))" "$TMP/q-needs.png"
magick "$TMP/q-needs.png" -fill black -draw "circle $((28 * k)),$((28 * k)) $((28 * k)),$((28 * k - 115))" \
  "$TMP/q-browsing.png"
for estado in idle working paused offline update attention browsing needs; do
  png "$SAIDA/tray/$estado.png" -size 36x36 xc:black \
    \( "$TMP/q-$estado.png" -alpha off -colorspace gray -filter box -resize 36x36 \) -compose copy_opacity -composite
done

# Windows: o mestre do .ico e as figuras do instalador.
png "$SAIDA/icone-windows-1024.png" "$MESTRE" -alpha off -resize 1024x1024 "$TMP/tile.png" \
  -compose copy_opacity -composite
bmp "$SAIDA/instalador/side.bmp" -size 328x628 "gradient:$NOITE_ALTO-$NOITE_BAIXO" \
  -fill '#f3e7b0' -draw 'circle 250,110 250,150' -fill "$NOITE_ALTO" -draw 'circle 267,98 267,134' \
  \( "$TMP/sapo.png" -resize 340x \) -gravity south -compose over -composite
bmp "$SAIDA/instalador/side-done.bmp" -size 328x628 "gradient:$CEU_ALTO-$CEU_BAIXO" \
  \( "$TMP/sapo.png" -resize 340x \) -gravity south -compose over -composite
bmp "$SAIDA/instalador/header.bmp" -size 114x300 "gradient:$CEU_ALTO-#ffffff" -rotate 90 \
  \( "$TMP/sapo.png" -resize 130x \) -gravity southeast -geometry +6+0 -compose over -composite

for arquivo in "$SAIDA"/app-icons/*.png "$SAIDA"/tray/*.png "$SAIDA"/icone-windows-1024.png "$SAIDA"/instalador/*.bmp; do
  printf '%s\t%s\n' "${arquivo#"$SAIDA"/}" "$(magick identify -format '%m %wx%h %[channels]' "$arquivo")"
done
