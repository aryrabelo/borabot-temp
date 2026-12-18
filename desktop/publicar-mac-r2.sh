#!/usr/bin/env bash
# Sobe o .dmg de uma versão para o link fixo dos beta testers no R2 (bucket borabot-desktop-releases, prefixo mac/):
#   https://dl.bora.bot/mac/Bora.Bot.dmg          (sempre a última; Cache-Control 300 s na borda, a zona força 4 h no navegador)
#   https://dl.bora.bot/mac/Bora.Bot-<versão>.dmg (fixo, imutável)
# Rodar depois de publicar a release desktop-v<versão> (é ela que o botão e o updater do app.bora.bot leem).
#   desktop/publicar-mac-r2.sh <versão> <pasta do build (BORABOT_DESKTOP_SAIDA do construir.sh)>
# Nunca consulta a URL pública antes do envio: a borda guarda 404 por 4 h por URL (desktop/publicar.sh do agentic-platform).
set -euo pipefail
V=${1:?versão, ex.: 0.2.1}
S=${2:?pasta do build (BORABOT_DESKTOP_SAIDA do construir.sh)}
DMG="$S/agentes_${V}_universal.dmg"
[ -s "$DMG" ] || { echo "ABORTA: falta $DMG"; exit 1; }
[ "$(shasum -a 256 "$DMG" | cut -d' ' -f1)" = "$(cut -d' ' -f1 < "$DMG.sha256")" ] || { echo "ABORTA: o .dmg não bate com o .sha256"; exit 1; }
CONTA=$(sed -n 's/^cloudflare_account_id *= *"\([0-9a-f]\{32\}\)".*/\1/p' "$HOME/Sites/personal-team/agentic-platform/infra/terraform.tfvars")
[ -n "$CONTA" ] || { echo "ABORTA: sem cloudflare_account_id"; exit 1; }
# shellcheck disable=SC2016 # expandido no bash filho, onde o token existe
ops exec cf-borabot-releases-r2-api-key --as R2_TOKEN -- bash -c '
set -euo pipefail
conta=$1 dmg=$2 v=$3
segredo=$(printf %s "$R2_TOKEN" | shasum -a 256 | cut -d" " -f1)
id=$(curl -sS -K <(printf "header = \"Authorization: Bearer %s\"\n" "$R2_TOKEN") https://api.cloudflare.com/client/v4/user/tokens/verify | jq -re .result.id)
s3() { curl -sS -K <(printf "user = \"%s:%s\"\n" "$id" "$segredo") --aws-sigv4 "aws:amz:auto:s3" "$@"; }
base="https://$conta.r2.cloudflarestorage.com/borabot-desktop-releases"
c=$(s3 -o /dev/null -w "%{http_code}" -I "$base/mac/Bora.Bot-$v.dmg"); [ "$c" = 404 ] || { echo "ABORTA: mac/Bora.Bot-$v.dmg já existe ($c)"; exit 1; }
put() {
  local c
  c=$(s3 -o /dev/null -w "%{http_code}" -X PUT -H "Content-Type: application/x-apple-diskimage" -H "Cache-Control: $3" \
    -H "Content-Disposition: attachment; filename=\"$2\"" --data-binary @"$dmg" "$base/$1")
  [ "$c" = 200 ] || { echo "FALHA: PUT $1 -> HTTP $c"; exit 1; }
  echo "enviado $1"
}
put "mac/Bora.Bot-$v.dmg" "Bora.Bot-$v.dmg" "public, max-age=31536000, immutable"
put mac/Bora.Bot.dmg Bora.Bot.dmg "public, max-age=300"
' _ "$CONTA" "$DMG" "$V"
L=$(cut -c1-64 "$DMG.sha256")
for u in "https://dl.bora.bot/mac/Bora.Bot-$V.dmg" https://dl.bora.bot/mac/Bora.Bot.dmg; do
  r=$(curl -sS "$u" | shasum -a 256 | cut -c1-64)
  [ "$r" = "$L" ] && echo "OK $u" || echo "DIFERENTE $u (a borda pode levar até 5 min no link fixo)"
done
