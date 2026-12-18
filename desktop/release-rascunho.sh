#!/usr/bin/env bash
# Cria a release desktop-v<versão> do app Bora.Bot em aryrabelo/bora-bot-desktop-releases como RASCUNHO, com os 4
# arquivos que o servidor lê (apps/server/src/routes/desktop.ts, desktopAssets): o .dmg e o .sha256 dele, o pacote do
# updater e o .sig. Rascunho não aparece para o servidor (`!r.draft`): publicar é outro passo, com o Ary
# (desktop/README.md, "Publicar").
#   desktop/release-rascunho.sh <versão> <pasta do build (BORABOT_DESKTOP_SAIDA do construir.sh)>
# Confere antes: sha256 do .dmg = o do .sha256, o .dmg notarizado (stapler + spctl), o .sig da chave do app (id
# 9700a6a341d5caae), nenhuma release com a tag. Confere depois: rascunho com exatamente os 4 arquivos e tamanhos
# iguais aos locais.
set -euo pipefail
REPO=aryrabelo/bora-bot-desktop-releases
V=${1:?versão, ex.: 0.2.1}
TAG=desktop-v$V
S=${2:?pasta do build (BORABOT_DESKTOP_SAIDA do construir.sh)}
B="agentes_${V}_universal"
ARQ=("$S/$B.dmg" "$S/$B.dmg.sha256" "$S/$B.app.tar.gz" "$S/$B.app.tar.gz.sig")
ID_APP=9700a6a341d5caae
for f in "${ARQ[@]}"; do [ -s "$f" ] || { echo "ABORTA: falta $f"; exit 1; }; done
[ "$(shasum -a 256 "$S/$B.dmg" | cut -d' ' -f1)" = "$(cut -d' ' -f1 < "$S/$B.dmg.sha256")" ] || { echo "ABORTA: o .dmg não bate com o .sha256"; exit 1; }
xcrun stapler validate "$S/$B.dmg" >/dev/null || { echo "ABORTA: o .dmg não está grampeado"; exit 1; }
spctl -a -vv -t install "$S/$B.dmg" 2>&1 | grep -q 'source=Notarized Developer ID' || { echo "ABORTA: o Gatekeeper não vê o .dmg notarizado"; exit 1; }
ID_SIG=$(base64 -d < "$S/$B.app.tar.gz.sig" | sed -n 2p | base64 -d | head -c 10 | tail -c 8 | od -An -tx1 | tr -d ' \n')
[ "$ID_SIG" = "$ID_APP" ] || { echo "ABORTA: o .sig é da chave $ID_SIG, o app confia na $ID_APP"; exit 1; }
if gh-personal release view "$TAG" --repo "$REPO" >/dev/null 2>&1; then echo "ABORTA: $TAG já existe em $REPO"; exit 1; fi
NOTAS=$(mktemp "$HOME/Sites/temp-files/release-notas-XXXXXX")
cat > "$NOTAS" <<EOF
Bora.Bot $V para Mac (universal: Apple Silicon e Intel), notarizado pela Apple.

Base: agentes.chat (AGPL-3.0), apps/desktop da tag do upstream, com a marca do Bora.Bot. Fonte correspondente:
https://github.com/aryrabelo/borabot-temp
EOF
gh-personal release create "$TAG" --repo "$REPO" --draft --title "Bora.Bot $V" --notes-file "$NOTAS" "${ARQ[@]}"
mv "$NOTAS" "$NOTAS.usado"
DADOS=$(gh-personal release view "$TAG" --repo "$REPO" --json isDraft,assets)
[ "$(jq -r .isDraft <<<"$DADOS")" = true ] || { echo "FALHA: $TAG não ficou como rascunho"; exit 1; }
[ "$(jq -r '.assets | length' <<<"$DADOS")" = 4 ] || { echo "FALHA: $TAG não tem 4 arquivos"; exit 1; }
for f in "${ARQ[@]}"; do
  [ "$(jq -r --arg n "${f##*/}" '.assets[] | select(.name == $n) | .size' <<<"$DADOS")" = "$(wc -c < "$f" | tr -d ' ')" ] \
    || { echo "FALHA: ${f##*/} com tamanho diferente no GitHub"; exit 1; }
done
echo "RASCUNHO OK: $TAG em $REPO com os 4 arquivos; publicar: gh-personal release edit $TAG --repo $REPO --draft=false"
