#!/usr/bin/env bash
# Sobe o instalador do Windows para o R2 (bucket borabot-desktop-releases, prefixo win/; molde: desktop/publicar-mac-r2.sh):
#   https://dl.bora.bot/win/Bora.Bot-setup.exe          (sempre a última, max-age 300)
#   https://dl.bora.bot/win/Bora.Bot-<versão>-setup.exe (fixo, imutável)
#   desktop/publicar-win-r2.sh <versão> <pasta do artefato bora-bot-windows-x64: agentes_<versão>_x64-setup.exe e .sha256>
# O nome no R2 é o da marca; o agentes_* é o que o servidor lê na release (desktop/release-rascunho-win.sh).
# Nunca consulta a URL pública antes do envio: a borda guarda 404 por 4 h por URL.
set -euo pipefail
V=${1:?versão, ex.: 0.3.0}
S=${2:?pasta do artefato bora-bot-windows-x64}
EXE="$S/agentes_${V}_x64-setup.exe"
[ -s "$EXE" ] || { echo "ABORTA: falta $EXE"; exit 1; }
[ "$(shasum -a 256 "$EXE" | cut -d' ' -f1)" = "$(cut -d' ' -f1 < "$EXE.sha256")" ] || { echo "ABORTA: o .exe não bate com o .sha256"; exit 1; }
CONTA=$(sed -n 's/^cloudflare_account_id *= *"\([0-9a-f]\{32\}\)".*/\1/p' "$HOME/Sites/personal-team/agentic-platform/infra/terraform.tfvars")
[ -n "$CONTA" ] || { echo "ABORTA: sem cloudflare_account_id"; exit 1; }
# shellcheck disable=SC2016 # expandido no bash filho, onde o token existe
ops exec cf-borabot-releases-r2-api-key --as R2_TOKEN -- bash -c '
set -euo pipefail
conta=$1 exe=$2 v=$3
segredo=$(printf %s "$R2_TOKEN" | shasum -a 256 | cut -d" " -f1)
id=$(curl -sS -K <(printf "header = \"Authorization: Bearer %s\"\n" "$R2_TOKEN") https://api.cloudflare.com/client/v4/user/tokens/verify | jq -re .result.id)
s3() { curl -sS -K <(printf "user = \"%s:%s\"\n" "$id" "$segredo") --aws-sigv4 "aws:amz:auto:s3" "$@"; }
base="https://$conta.r2.cloudflarestorage.com/borabot-desktop-releases"
c=$(s3 -o /dev/null -w "%{http_code}" -I "$base/win/Bora.Bot-$v-setup.exe"); [ "$c" = 404 ] || { echo "ABORTA: win/Bora.Bot-$v-setup.exe já existe ($c)"; exit 1; }
put() {
  local c
  c=$(s3 -o /dev/null -w "%{http_code}" -X PUT -H "Content-Type: application/vnd.microsoft.portable-executable" -H "Cache-Control: $3" \
    -H "Content-Disposition: attachment; filename=\"$2\"" --data-binary @"$exe" "$base/$1")
  [ "$c" = 200 ] || { echo "FALHA: PUT $1 -> HTTP $c"; exit 1; }
  echo "enviado $1"
}
put "win/Bora.Bot-$v-setup.exe" "Bora.Bot-$v-setup.exe" "public, max-age=31536000, immutable"
put win/Bora.Bot-setup.exe Bora.Bot-setup.exe "public, max-age=300"
' _ "$CONTA" "$EXE" "$V"
L=$(cut -c1-64 "$EXE.sha256")
for u in "https://dl.bora.bot/win/Bora.Bot-$V-setup.exe" https://dl.bora.bot/win/Bora.Bot-setup.exe; do
  r=$(curl -sS "$u" | shasum -a 256 | cut -c1-64)
  [ "$r" = "$L" ] && echo "OK $u" || echo "DIFERENTE $u (a borda pode levar até 5 min no link fixo)"
done
