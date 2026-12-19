#!/usr/bin/env bash
# Cria a release desktop-v<versão> do app Bora.Bot para Windows em aryrabelo/bora-bot-desktop-releases como RASCUNHO,
# com os 3 arquivos que o servidor lê (apps/server/src/routes/desktop.ts, desktopAssets): agentes_<v>_x64-setup.exe
# (download e updater, o mesmo arquivo), o .sha256 e o .sig. O servidor procura cada plataforma na release mais nova
# que a tenha: uma release só com o Windows não tira o Mac da versão dele. Rascunho não aparece para o servidor
# (`!r.draft`): publicar é outro passo, com o Ary (desktop/README.md, "Publicar").
#   desktop/release-rascunho-win.sh <versão> <pasta do artefato bora-bot-windows-x64 do .github/workflows/desktop-windows.yml>
# Confere antes: sha256 do .exe = o do .sha256, o .sig da chave do app (id 9700a6a341d5caae) e válido para o .exe
# (minisign com a UPDATER_PUBKEY do aplicar.sh), nenhuma release com a tag. Confere depois: rascunho com exatamente os
# 3 arquivos e tamanhos iguais aos locais.
set -euo pipefail
REPO=aryrabelo/bora-bot-desktop-releases
V=${1:?versão, ex.: 0.3.1}
TAG=desktop-v$V
S=${2:?pasta do artefato bora-bot-windows-x64}
EXE="$S/agentes_${V}_x64-setup.exe"
ARQ=("$EXE" "$EXE.sha256" "$EXE.sig")
ID_APP=9700a6a341d5caae
for f in "${ARQ[@]}"; do [ -s "$f" ] || { echo "ABORTA: falta $f"; exit 1; }; done
[ "$(shasum -a 256 "$EXE" | cut -d' ' -f1)" = "$(cut -d' ' -f1 < "$EXE.sha256")" ] || { echo "ABORTA: o .exe não bate com o .sha256"; exit 1; }
ID_SIG=$(base64 -d < "$EXE.sig" | sed -n 2p | base64 -d | head -c 10 | tail -c 8 | od -An -tx1 | tr -d ' \n')
[ "$ID_SIG" = "$ID_APP" ] || { echo "ABORTA: o .sig é da chave $ID_SIG, o app confia na $ID_APP"; exit 1; }
PUBKEY=$(sed -nE "s/^UPDATER_PUBKEY='(.*)'$/\1/p" "$(dirname "$0")/aplicar.sh")
minisign -Vq -P "$(base64 -d <<<"$PUBKEY" | sed -n 2p)" -m "$EXE" -x <(base64 -d < "$EXE.sig") \
  || { echo "ABORTA: o .sig não vale para o .exe"; exit 1; }
if gh-personal release view "$TAG" --repo "$REPO" >/dev/null 2>&1; then echo "ABORTA: $TAG já existe em $REPO"; exit 1; fi
NOTAS=$(mktemp "$HOME/Sites/temp-files/release-notas-XXXXXX")
cat > "$NOTAS" <<EOF
Bora.Bot $V para Windows (x64), instalador NSIS sem assinatura do Windows (o SmartScreen avisa na primeira execução).

Base: agentes.chat (AGPL-3.0), apps/desktop da tag do upstream, com a marca do Bora.Bot. Fonte correspondente:
https://github.com/aryrabelo/borabot-temp
EOF
gh-personal release create "$TAG" --repo "$REPO" --draft --title "Bora.Bot $V (Windows)" --notes-file "$NOTAS" "${ARQ[@]}"
mv "$NOTAS" "$NOTAS.usado"
DADOS=$(gh-personal release view "$TAG" --repo "$REPO" --json isDraft,assets)
[ "$(jq -r .isDraft <<<"$DADOS")" = true ] || { echo "FALHA: $TAG não ficou como rascunho"; exit 1; }
[ "$(jq -r '.assets | length' <<<"$DADOS")" = 3 ] || { echo "FALHA: $TAG não tem 3 arquivos"; exit 1; }
for f in "${ARQ[@]}"; do
  [ "$(jq -r --arg n "${f##*/}" '.assets[] | select(.name == $n) | .size' <<<"$DADOS")" = "$(wc -c < "$f" | tr -d ' ')" ] \
    || { echo "FALHA: ${f##*/} com tamanho diferente no GitHub"; exit 1; }
done
echo "RASCUNHO OK: $TAG em $REPO com os 3 arquivos; publicar: gh-personal release edit $TAG --repo $REPO --draft=false"
