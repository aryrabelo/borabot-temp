#!/usr/bin/env bash
# Gera os ícones do Bora.Bot em marca/icones/, a partir do sapo do Bora.Bot
# (~/Sites/personal-team/agentic-platform/mobile/marca/sapo-mestre.png, 1254x1254, fundo preto),
# com os nomes, tamanhos e formatos dos originais de apps/web/public do agentes.chat v0.1.8
# (6576de5), mais os do manifesto do PWA (icon-192.png e icon-maskable-512.png, v0.1.16). marca/marca.mjs copia
# cada arquivo daqui para o mesmo caminho do dist. Também as artes do computador da nuvem (marca/runner/) e as que
# vão em /rostos/ (marca/rostos/*-recorte.png e computador-*.png, marca/rostos.mjs). Os PNG gerados
# ficam versionados; rode de novo só quando a arte mudar. Precisa de ImageMagick 7 (`magick`).
# Saída determinística: PNG sem chunks de data/hora; ICO montado à mão com os PNG embutidos.
#
#   marca/gerar-icones.sh [caminho/do/sapo-mestre.png]
#
# Fica de fora: email/sky-band.png, email/sky.png e email/shield.png, a faixa de céu de feltro com o sapo espiando e o
# escudo de feltro, composições em magick (rascunho sem IA, fibras de ruído sem semente) aprovadas em 2026-11-30 e
# gravadas aqui uma vez, sem data/hora; trocar pela arte final quando houver.
set -euo pipefail

MARCA_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null && pwd -P)
MESTRE=${1:-$HOME/Sites/personal-team/agentic-platform/mobile/marca/sapo-mestre.png}
SAIDA="$MARCA_DIR/icones"
NOME="Bora.Bot"
LEMA="Seu time e seus agentes, na mesma conversa."
FONTE="/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"
TINTA="#151514" # --ink do tema claro do upstream
OSSO="#efefec"  # --ink do tema escuro
PAPEL="#fdfdfc" # o fundo do logo-ink-tile.png do upstream
CEU_ALTO="#8cc3ff"
CEU_BAIXO="#e3eefd"
NOITE_ALTO="#0b0d11"
NOITE_BAIXO="#11253f"

command -v magick >/dev/null || { echo "gerar-icones.sh: FAIL: falta magick (ImageMagick 7)" >&2; exit 1; }
[[ -f "$MESTRE" ]] || { echo "gerar-icones.sh: FAIL: sem o sapo em $MESTRE" >&2; exit 1; }
[[ -f "$FONTE" ]] || { echo "gerar-icones.sh: FAIL: sem a fonte $FONTE (macOS)" >&2; exit 1; }

# Intermediários no scratch descartável (o disk-sweep limpa ~/Sites/temp-files).
TMP="$HOME/Sites/temp-files/$(date +%Y%m%d-%H%M%S)-gerar-icones-$$"
mkdir -p "$TMP" "$SAIDA/app-icons" "$SAIDA/email" "$SAIDA/onboarding"
touch "$TMP/.descartavel"

png() { # png <PNG24|PNG32> <saida> <entrada e operações...>: sem data/hora (mesmos bytes a cada execução)
  local formato=$1 saida=$2
  shift 2
  magick "$@" -strip -define png:exclude-chunks=date,time "$formato:$saida"
}
le() { # le <bytes> <valor>: inteiro sem sinal little-endian
  local i
  for ((i = 0; i < $1; i++)); do printf '%b' "\\x$(printf %02x $((($2 >> (8 * i)) & 255)))"; done
}
ico() { # ico <saida> <png>...: ICO com cada PNG embutido tal qual, como o favicon.ico do upstream
  local saida=$1 arquivo lado tamanho offset
  shift
  offset=$((6 + 16 * $#))
  {
    le 2 0
    le 2 1
    le 2 $#
    for arquivo in "$@"; do
      lado=$(magick identify -format %w "$arquivo")
      tamanho=$(($(wc -c <"$arquivo")))
      le 1 "$lado"
      le 1 "$lado"
      le 2 0
      le 2 1
      le 2 32
      le 4 "$tamanho"
      le 4 "$offset"
      offset=$((offset + tamanho))
    done
    cat "$@"
  } >"$saida"
}
arredondar() { # arredondar <entrada> <lado> <saida>: quadrado com cantos de 22% (como o do upstream)
  local raio=$(($2 * 22 / 100))
  png PNG32 "$3" "$1" -resize "$2x$2!" \
    \( -size "$2x$2" xc:none -fill white -draw "roundrectangle 0,0 $(($2 - 1)),$(($2 - 1)) $raio,$raio" \) \
    -compose copy_opacity -composite
}
ico_de() { # ico_de <entrada quadrada> <saida.ico>: 16, 32 e 48, arredondados
  local base
  base=$(basename "$2" .ico)
  for lado in 16 32 48; do arredondar "$1" "$lado" "$TMP/$base-$lado.png"; done
  ico "$2" "$TMP/$base-16.png" "$TMP/$base-32.png" "$TMP/$base-48.png"
}

# Máscaras no tamanho do mestre. Verde = corpo; sapo = tudo que o preto do fundo, ligado ao canto de
# cima, não alcança (inclui os olhos); silhueta = sapo sem os olhos.
magick "$MESTRE" -alpha off -fx 'g-max(r,b)>0.06 ? 1 : 0' -colorspace gray "$TMP/verde.png"
magick "$TMP/verde.png" -fill red -draw 'color 0,0 floodfill' -fx 'r>0.5 && g<0.5 ? 0 : 1' \
  -alpha off -colorspace gray "$TMP/mascara.png"
magick "$TMP/mascara.png" "$TMP/verde.png" -compose minus_src -composite -alpha off \
  -morphology Open Disk:8 -colorspace gray "$TMP/olhos.png"
magick "$TMP/mascara.png" "$TMP/olhos.png" -compose minus_src -composite -alpha off \
  -colorspace gray "$TMP/silhueta.png"
magick "$MESTRE" -alpha off "$TMP/mascara.png" -compose copy_opacity -composite "PNG32:$TMP/sapo.png"
magick -size 1254x1254 xc:white "$TMP/silhueta.png" -compose copy_opacity -composite "PNG32:$TMP/silhueta-branca.png"

# Fundos dos ícones de app (o upstream tem céu de dia, noite e lua).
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
for nome in sky night moon peekSky peekNight; do
  png PNG24 "$SAIDA/app-icons/$nome.png" "$TMP/$nome.png" -resize 160x160
  ico_de "$TMP/$nome.png" "$SAIDA/app-icons/$nome.ico"
done

# Favicons, ícones do PWA e do iOS: o mestre inteiro.
ico_de "$MESTRE" "$SAIDA/favicon.ico"
arredondar "$MESTRE" 128 "$TMP/favicon-128.png"
{
  printf '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><title>%s</title>' "$NOME"
  printf '<image width="32" height="32" href="data:image/png;base64,%s"/></svg>\n' "$(base64 <"$TMP/favicon-128.png" | tr -d '\n')"
} >"$SAIDA/favicon.svg"
png PNG24 "$SAIDA/apple-touch-icon.png" "$MESTRE" -alpha off -resize 180x180
png PNG24 "$SAIDA/icon-512.png" "$MESTRE" -alpha off -resize 512x512
# Manifesto do PWA: o 192 e o maskable. No maskable, o mestre a 80% da largura (o círculo que a máscara redonda mostra,
# como o `maskable` de packages/ui/scripts/app-icons.mjs do upstream), encostado embaixo como no mestre, sobre o preto
# do próprio fundo dele.
png PNG24 "$SAIDA/icon-192.png" "$MESTRE" -alpha off -resize 192x192
png PNG24 "$SAIDA/icon-maskable-512.png" -size 512x512 xc:black \( "$MESTRE" -alpha off -resize 410x410 \) \
  -gravity south -compose over -composite -alpha off
# Badge de notificação (Android): silhueta branca sobre transparente, como o do upstream.
png PNG32 "$SAIDA/push-badge.png" "$TMP/silhueta-branca.png" -resize 96x96

# E-mail: a marca (104) e o wordmark (346x72, o dobro do 173x36 do layout.ts) em tinta, osso e
# tinta sobre um ladrilho da cor da página.
arredondar "$MESTRE" 104 "$SAIDA/email/mark.png"
arredondar "$MESTRE" 64 "$TMP/marca-64.png"
wordmark() { # wordmark <cor do texto> <saida>
  magick -size 346x72 xc:none "$TMP/marca-64.png" -geometry +4+4 -compose over -composite \
    \( -background none -fill "$1" -font "$FONTE" -size 262x44 -gravity west "label:$NOME" \) \
    -gravity northwest -geometry +80+14 -compose over -composite "PNG32:$2"
}
wordmark "$TINTA" "$TMP/logo-ink.png"
wordmark "$OSSO" "$TMP/logo-bone.png"
png PNG32 "$SAIDA/email/logo-ink.png" "$TMP/logo-ink.png"
png PNG32 "$SAIDA/email/logo-bone.png" "$TMP/logo-bone.png"
png PNG32 "$SAIDA/email/logo-ink-tile.png" \
  \( -size 346x72 xc:none -fill "$PAPEL" -draw 'roundrectangle 0,0 345,71 14,14' \) \
  "$TMP/logo-ink.png" -compose over -composite

# E-mail sem pixel (2026-11-30): os 13 agentes dos e-mails viram o rosto de feltro de marca/rostos/, redondo e com o
# anel roxo do app (#7c5cff), nos nomes e tamanhos do upstream: agent-<cor>.png de 64x64 e os "inteiros" da trupe,
# 72x92, com o rosto de 64 encostado embaixo à esquerda, na base dos outros. Os inteiros são agentes conhecidos e vão
# pelo nome (Theo, Ada, Lia, Atlas, Lodi: ROSTO_POR_NOME de marca/rostos.mjs); os da cor não têm nome nem acessório no
# e-mail e vão pela roupa do rosto. O avatar.png (176x176, sem uso na 0.1.19) é o sapo.
rosto_email() { # rosto_email <rosto> <saida> <tamanho>
  png PNG32 "$2" "$MARCA_DIR/rostos/$1.webp" -resize 64x64 \
    \( -size 64x64 xc:none -fill white -draw 'circle 31.5,31.5 31.5,0' \) -compose copy_opacity -composite \
    -compose over -fill none -stroke "#7c5cff" -strokewidth 2 -draw 'circle 31.5,31.5 31.5,1' \
    -background none -gravity southwest -extent "$3"
}
while read -r arquivo rosto tamanho; do
  rosto_email "$rosto" "$SAIDA/email/$arquivo.png" "$tamanho"
done <<'MAPA'
agent-indigo-round-cap vendas 72x92
agent-green-wide-headphones desenvolvimento 72x92
agent-rose-dots-flower conteudo 72x92
agent-amber-round-antenna operacoes 72x92
agent-teal-happy-headset braco-direito 72x92
agent-sky-round-headset braco-direito 72x92
agent-sky vendas 64x64
agent-indigo operacoes 64x64
agent-teal desenvolvimento 64x64
agent-green atendimento 64x64
agent-amber conteudo 64x64
agent-graphite braco-direito 64x64
agent-violet financas 64x64
agent-rose generico 64x64
MAPA
arredondar "$MESTRE" 176 "$SAIDA/email/avatar.png"

# E-mails de computador e de celular (2026-12-11): computer.png (124x168, COMPUTER do layout.ts), phone.png e
# phone-off.png (116x168, HANDSET) sem pixel: gabinete claro com a tela da noite e a cabeça do sapo, e o celular com o
# céu e o sapo espiando (ou apagado). Desenhados a 4x e reduzidos. Rascunho plano em magick, aprovado pelo Ary; a arte
# final está proposta na issue das artes para IA.
magick "$TMP/sapo.png" -trim +repage -gravity north -crop 100%x55%+0+0 +repage "$TMP/cabeca.png"
GRADE=""
for y in 360 410 460 510; do for x in 96 144 192 240 288 336 384; do GRADE+="circle $x,$y $((x + 9)),$y "; done; done
png PNG32 "$SAIDA/email/computer.png" -size 496x672 xc:none -fill '#c9c8c1' -draw 'roundrectangle 24,8 472,664 40,40' \
  -fill '#efefec' -draw 'roundrectangle 24,8 460,648 40,40' -fill "$TINTA" -draw 'roundrectangle 72,72 412,300 18,18' \
  \( -size 320x208 "gradient:$NOITE_BAIXO-$NOITE_ALTO" \) -geometry +82+82 -compose over -composite \
  \( "$TMP/cabeca.png" -resize 220x \) -gravity north -geometry -6+150 -compose over -composite -gravity northwest \
  -fill '#b9b9b4' -draw "$GRADE" -fill '#1d6338' -draw 'circle 380,600 392,600' -resize 124x168
celular() { # celular <saida> <operações da tela...>: moldura de 464x672 reduzida a 116x168
  local saida=$1
  shift
  png PNG32 "$saida" -size 464x672 xc:none -fill '#9a9a94' -draw 'roundrectangle 452,170 464,260 4,4' \
    -fill "$TINTA" -draw 'roundrectangle 8,8 452,664 56,56' "$@" \
    -gravity northwest -fill "$TINTA" -draw 'roundrectangle 196,40 268,60 10,10' -resize 116x168
}
celular "$SAIDA/email/phone.png" \
  \( -size 412x620 "gradient:#4a90ff-#d2e6fd" \( -size 412x620 xc:none -fill white -draw 'roundrectangle 0,0 411,619 40,40' \) \
  -compose copy_opacity -composite \) -geometry +26+26 -compose over -composite \
  \( "$TMP/cabeca.png" -resize 300x \) -gravity south -geometry -4+40 -compose over -composite
celular "$SAIDA/email/phone-off.png" -fill '#1f1f1e' -draw 'roundrectangle 26,26 437,645 40,40'

# Sem pixel (2026-12-11, aprovados pelo Ary): app-icons/night-sky.png (512x512), o céu do ícone "Night" onde o app
# desenha o agente do workspace, sem agente: a noite dos ícones com um brilho azul no meio e estrelas redondas; e
# onboarding/person-31.jpg (112x112), a pessoa "você" da prévia do time: o rosto de feltro genérico de marca/rostos/
# sobre o roxo do original.
ESTRELAS=""
for estrela in 70,70,3 264,38,2 440,86,3 56,296,2 456,408,3 152,456,2 360,456,2 400,200,1.5 120,180,1.5; do
  IFS=, read -r x y raio <<<"$estrela"
  ESTRELAS+="circle $x,$y $(awk "BEGIN{print $x + $raio}"),$y "
done
png PNG24 "$SAIDA/app-icons/night-sky.png" -size 512x512 "gradient:$NOITE_ALTO-$NOITE_BAIXO" \
  \( -size 512x512 'radial-gradient:#1d4f86-none' -alpha set -channel A -evaluate multiply 0.55 +channel \) \
  -compose over -composite -fill '#cfe3ff' -draw "$ESTRELAS" -alpha off
magick "$MARCA_DIR/rostos/generico.webp" -alpha set -bordercolor black -border 1 -fuzz 8% -fill none \
  -draw 'color 0,0 floodfill' -shave 1x1 \( +clone -alpha extract -morphology Erode Disk:1 \) \
  -compose copy_opacity -composite "PNG32:$TMP/pessoa.png"
magick -size 192x192 xc:'#8f78e6' "$TMP/pessoa.png" -compose over -composite -resize 112x112 -strip -quality 90 \
  "$SAIDA/onboarding/person-31.jpg"

# Onda 4 sem pixel (2026-12-11, aprovados pelo Ary; os nomes e caminhos em marca/rostos.mjs, servidos em /rostos/):
# - <rosto>-recorte.png (192x192): o rosto de feltro sem o preto do fundo (floodfill da borda, como a pessoa acima, mas
#   com fuzz de 1%: com 8% o floodfill come o cabelo e a roupa escuros que tocam a borda), o que vai sobre outro fundo:
#   o ícone do app com o agente e a autonomia da missão.
# - computador-<mac|windows|linux>-<online|paused|offline>.png (altura 192): o retrato liso do computador no lugar do
#   canvas em pixels (ComputerPortrait), desenhado a 4x: o notebook, o monitor e o gabinete do e-mail, com a tela do céu e
#   a cabeça do sapo quando ligado, a mesma escurecida quando pausado, e apagada quando desligado.
for rosto in braco-direito conteudo vendas atendimento financas operacoes desenvolvimento generico; do
  png PNG32 "$MARCA_DIR/rostos/$rosto-recorte.png" "$MARCA_DIR/rostos/$rosto.webp" -alpha set -bordercolor black -border 1 \
    -fuzz 1% -fill none -draw 'color 0,0 floodfill' -shave 1x1 \( +clone -alpha extract -morphology Erode Disk:1 \) \
    -compose copy_opacity -composite
done
tela() { # tela <largura> <altura> <estado> <saida>
  case $3 in
    offline) magick -size "$1x$2" xc:'#1f1f1e' "$4" ;;
    paused) magick -size "$1x$2" "gradient:#4a90ff-#d2e6fd" \( "$TMP/cabeca.png" -resize "$(($1 * 55 / 100))x" \) \
      -gravity south -compose over -composite -fill "$NOITE_ALTO" -colorize 45% "$4" ;;
    *) magick -size "$1x$2" "gradient:#4a90ff-#d2e6fd" \( "$TMP/cabeca.png" -resize "$(($1 * 55 / 100))x" \) \
      -gravity south -compose over -composite "$4" ;;
  esac
}
for estado in online paused offline; do
  tela 424 298 "$estado" "$TMP/tela-mac.png"
  magick -size 576x400 xc:none -fill '#c9c8c1' -draw 'roundrectangle 64,8 512,330 22,22' -fill "$TINTA" \
    -draw 'roundrectangle 72,16 504,322 16,16' "$TMP/tela-mac.png" -geometry +76+20 -compose over -composite \
    -fill '#dcdbd5' -draw 'path "M 24,340 L 552,340 L 576,372 Q 576,384 560,384 L 16,384 Q 0,384 0,372 Z"' \
    -fill '#b9b9b4' -draw 'roundrectangle 240,340 336,352 6,6' "$TMP/mac-$estado.png"
  tela 440 264 "$estado" "$TMP/tela-windows.png"
  magick -size 496x448 xc:none -fill "$TINTA" -draw 'roundrectangle 8,8 488,312 20,20' "$TMP/tela-windows.png" \
    -geometry +28+28 -compose over -composite -fill '#c9c8c1' -draw 'rectangle 224,312 272,392' \
    -fill '#dcdbd5' -draw 'roundrectangle 136,388 360,416 12,12' "$TMP/windows-$estado.png"
  tela 320 208 "$estado" "$TMP/tela-linux.png"
  luz='#1d6338'
  [[ $estado == offline ]] && luz='#b9b9b4'
  magick -size 496x672 xc:none -fill '#c9c8c1' -draw 'roundrectangle 24,8 472,664 40,40' -fill '#efefec' \
    -draw 'roundrectangle 24,8 460,648 40,40' -fill "$TINTA" -draw 'roundrectangle 72,72 412,300 18,18' \
    "$TMP/tela-linux.png" -geometry +82+82 -compose over -composite -fill '#b9b9b4' -draw "$GRADE" -fill "$luz" \
    -draw 'circle 380,600 392,600' "$TMP/linux-$estado.png"
  for tipo in mac windows linux; do
    png PNG32 "$MARCA_DIR/rostos/computador-$tipo-$estado.png" "$TMP/$tipo-$estado.png" -resize x192
  done
done

# Computador da nuvem (marca/runner/, que marca/marca.mjs põe em base64 no runner/agentes-runner.mjs): o botão do menu
# do XFCE (32x32), o mestre arredondado; o papel de parede (1280x900), céu em degradê com o sapo espiando no canto e
# o botão com o nome embaixo à esquerda, no lugar do logo do agentes.chat. Aprovados pelo Ary em 2026-12-11.
mkdir -p "$MARCA_DIR/runner"
png PNG32 "$MARCA_DIR/runner/desktop-mark.png" "$MESTRE" -resize 32x32 \
  \( -size 32x32 xc:none -fill white -draw 'roundrectangle 0,0 31,31 7,7' \) -compose copy_opacity -composite
magick -background none -fill "$TINTA" -font "$FONTE" -pointsize 24 "label:$NOME" "$TMP/nome-24.png"
png PNG24 "$MARCA_DIR/runner/desktop-wallpaper.png" -size 1280x900 "gradient:#4a90ff-#d2e6fd" \
  \( "$TMP/sapo.png" -background none -rotate -14 -resize 460x460 \) -gravity southeast -geometry -40-90 -compose over -composite \
  "$MARCA_DIR/runner/desktop-mark.png" -gravity southwest -geometry +38+16 -compose over -composite \
  "$TMP/nome-24.png" -gravity southwest -geometry +78+17 -compose over -composite -alpha off
# A área de trabalho em repouso do computador da nuvem (computer/desktop-rest.png, 1280x900, v0.1.31: a imagem que o
# painel mostra no lugar da tela quando não há o que ver): o papel de parede acima e a barra de apps do upstream, com o
# sapo no lugar do ícone do agentes.chat; o globo, a pasta e o terminal redesenhados lisos, nas mesmas posições.
mkdir -p "$SAIDA/computer"
png PNG24 "$SAIDA/computer/desktop-rest.png" "$MARCA_DIR/runner/desktop-wallpaper.png" \
  -fill '#f9fcff' -draw 'roundrectangle 541,845 738,892 16,16' \
  \( "$MARCA_DIR/runner/desktop-mark.png" -resize 28x28 \) -geometry +557+855 -compose over -composite \
  -fill '#4a90e2' -draw 'circle 617,869 617,855' \
  -fill none -stroke white -strokewidth 1.5 -draw 'ellipse 617,869 6,14 0,360' -draw 'line 603,869 631,869' \
  -draw 'line 605,862 629,862' -draw 'line 605,876 629,876' -stroke none \
  -fill '#4a90e2' -draw 'roundrectangle 649,857 661,863 2,2' -fill '#6aaeef' -draw 'roundrectangle 649,860 677,882 3,3' \
  -fill '#2a2d33' -draw 'roundrectangle 695,855 723,883 6,6' \
  -fill none -stroke white -strokewidth 2 -draw 'polyline 701,862 706,867 701,872' -draw 'line 708,874 716,874' \
  -stroke none -alpha off
# Cartão de compartilhamento (1200x630): o sapo à direita, o nome e o lema à esquerda.
png PNG24 "$SAIDA/og.png" -size 1200x630 xc:black \
  \( "$TMP/sapo.png" -resize 560x560 \) -gravity southeast -geometry +0+0 -compose over -composite \
  \( -background none -fill white -font "$FONTE" -size 500x100 -gravity west "label:$NOME" \) \
  -gravity northwest -geometry +64+210 -compose over -composite \
  \( -background none -fill '#b9b9b4' -font "$FONTE" -size 500x80 -gravity west "caption:$LEMA" \) \
  -gravity northwest -geometry +64+330 -compose over -composite -alpha off

find "$SAIDA" -type f | sort | while read -r arquivo; do
  printf '%s\t' "${arquivo#"$SAIDA"/}"
  # O SVG só embute um PNG: o identify tentaria abrir o href como arquivo.
  if [[ $arquivo == *.svg ]]; then printf 'SVG %s bytes' "$(($(wc -c <"$arquivo")))"
  else magick identify -format '%m %wx%h %[channels];' "$arquivo"; fi
  echo
done
