#!/usr/bin/env bash
# Monta o app de Mac "Bora.Bot" (o apps/desktop do agentes.chat, Tauri 2) numa pasta nova, a partir de uma
# tag do upstream, e falha se sobrar marca ou endereço do agentes.chat onde não deveria. Uso: desktop/README.md.
#
#   desktop/aplicar.sh [--destino PASTA] [TAG]
#
# TAG: padrão o TAG do UPSTREAM (o pin do deploy). PASTA: nova (ou vazia); padrão ~/Sites/temp-files/<ts>-desktop-bora.
# Env: CHAT_UPSTREAM_CLONE (clone do agentes-chat/agentes-chat com a tag),
#      BORABOT_DESKTOP_SERVIDOR (o servidor do app: https://host; padrão https://app.bora.bot),
#      BORABOT_DESKTOP_VERSAO (versão do app, linha própria; padrão 0.4.1).
set -euo pipefail

DESKTOP_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
UPSTREAM=${CHAT_UPSTREAM_CLONE:-$HOME/Sites/temp-files/20261127-bump-0118/upstream}
SERVIDOR=${BORABOT_DESKTOP_SERVIDOR:-https://app.bora.bot}
VERSAO=${BORABOT_DESKTOP_VERSAO:-0.4.1}
NOME="Bora.Bot"
APP_ID="bot.bora.desktop"
ESQUEMA="borabot"
# A chave pública do updater (tauri signer generate, 2026-12-08). A privada está no 1Password, só pelo ops:
# chat-bora-bot-desktop-tauri-signing-private-key (sem senha), como TAURI_SIGNING_PRIVATE_KEY do construir.sh.
UPDATER_PUBKEY='dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IEFFQ0FENTQxQTNBNjAwOTcKUldTWEFLYWpRZFhLcm1iczRYTlRuWHhpUkVkZjE0eXVLZHNOWGZITkpjbzFtRXZIbG1SSE90NUQK'
APP=apps/desktop
# O que o app usa do monorepo: o próprio app, o servidor (o runner, sidecar do app, sai de apps/server/runner) e os
# pacotes. apps/web e apps/mobile ficam fora: o bun avisa e pula esses dois workspaces do lockfile.
COPIAR=(package.json bun.lock bunfig.toml tsconfig.base.json patches LICENSE NOTICE "$APP" apps/server packages)
# Literais do upstream que trocamos no código inteiro do app (testes inclusive, para continuarem coerentes).
CLOUD_UPSTREAM='https://app.agentes.chat'
ID_UPSTREAM='chat.agentes.desktop'
# "agentes.chat" visível: a palavra solta, fora de endereço (https://agentes.chat/docs, app.agentes.chat) e de
# nome de pacote (@agenteschat/*), também em composto com hífen ("die agentes.chat-App"). "agentes" sozinho é palavra
# do português e fica.
export MARCA_SOLTA='(?<![\w./@:-])agentes\.chat(?![\w/]|\.[A-Za-z0-9])'
# Chaves do @agenteschat/i18n que a regra de marca não toca (as mesmas da marca/): basedOn e copyright são a
# atribuição do NOTICE; agenteschatName é o agentes.chat como app de origem numa importação.
export PROTEGIDA='\b(basedOn|copyright|agenteschatName)"?\s*:'

falha() {
  echo "aplicar.sh: FAIL: $*" >&2
  exit 1
}

uso() {
  sed -n '2,10p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

DESTINO=
TAG=$(sed -n 's/^TAG=//p' "$DESKTOP_DIR/../UPSTREAM")
while (($#)); do
  case $1 in
    --destino) [[ -n ${2:-} ]] || falha "--destino sem valor"; DESTINO=$2; shift 2 ;;
    -h | --help) uso; exit 0 ;;
    -*) falha "argumento desconhecido $1" ;;
    *) TAG=$1; shift ;;
  esac
done

for bin in git jq perl bun; do
  command -v "$bin" >/dev/null || falha "falta $bin no PATH"
done
# O tiffutil só monta o fundo do .dmg: fora do Mac (o job Linux do workflow do Windows) o passo é pulado.
MAC=0
[[ $(uname -s) == Darwin ]] && MAC=1
((MAC == 0)) || command -v tiffutil >/dev/null || falha "falta tiffutil no PATH"
[[ $SERVIDOR =~ ^https://[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]] ||
  falha "BORABOT_DESKTOP_SERVIDOR precisa ser só https://host, sem porta nem caminho: $SERVIDOR"
[[ $VERSAO =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || falha "BORABOT_DESKTOP_VERSAO não é x.y.z: $VERSAO"
[[ -d $UPSTREAM ]] || falha "clone do upstream não existe: $UPSTREAM (CHAT_UPSTREAM_CLONE)"
git -C "$UPSTREAM" rev-parse --verify --quiet "$TAG^{commit}" >/dev/null ||
  falha "a tag $TAG não está em $UPSTREAM (git -C $UPSTREAM fetch --tags)"

if [[ -z $DESTINO ]]; then
  DESTINO="$HOME/Sites/temp-files/$(date +%Y%m%d-%H%M%S)-desktop-bora"
fi
if [[ -e $DESTINO ]] && [[ -n $(ls -A "$DESTINO") ]]; then
  falha "$DESTINO já existe e não está vazia: o app sai sempre de uma pasta nova"
fi
mkdir -p "$DESTINO"
touch "$DESTINO/.descartavel"
D="$DESTINO/$APP"

# Troca o trecho $2 por $3 em $1 (relativo a $D), exatamente $4 vezes: se o número mudou, o upstream mudou ali e a
# regra precisa de revisão antes do build.
trocar() {
  local arquivo=$1 velho=$2 novo=$3 vezes=$4 achou
  achou=$(VELHO=$velho perl -0ne '$n += () = /\Q$ENV{VELHO}\E/g; END { print $n + 0 }' "$D/$arquivo")
  [[ $achou == "$vezes" ]] || falha "$arquivo: \"$velho\" aparece $achou vez(es), esperado $vezes"
  VELHO=$velho NOVO=$novo perl -0pi -e 's/\Q$ENV{VELHO}\E/$ENV{NOVO}/g' "$D/$arquivo"
}

# 1. Os arquivos da tag, numa pasta nova.
git -C "$UPSTREAM" archive "$TAG" -- "${COPIAR[@]}" | tar -x -C "$DESTINO"

# 2. Código que a troca de literais não resolve (desktop/patches/*.patch): primeira abertura pulada e servidor fixo,
#    esquema borabot no lugar do agenteschat, relatório de problema desligado, sem o retrato do Mac em pixel.
#    Conflito para tudo.
for patch in "$DESKTOP_DIR"/patches/*.patch; do
  (cd "$DESTINO" && git apply --whitespace=nowarn "$patch") || falha "patch não aplica em $TAG: $(basename "$patch")"
done

# 3. Servidor e identificador: o "agentes.chat Cloud" vira o nosso servidor (CLOUD em servers.rs, CLOUD_SERVER do
#    @agenteschat/client, a capability das páginas, o is_app_download) e o id do upstream vira o nosso.
arquivos_com() {
  grep -rlF --exclude='*.md' -- "$1" "$D" "$DESTINO/packages/client/src/lib/server.ts" || true
}
mapfile -t COM_CLOUD < <(arquivos_com "$CLOUD_UPSTREAM")
((${#COM_CLOUD[@]})) || falha "$CLOUD_UPSTREAM não aparece no app: o upstream mudou o endereço da nuvem"
VELHO=$CLOUD_UPSTREAM NOVO=$SERVIDOR perl -pi -e 's/\Q$ENV{VELHO}\E/$ENV{NOVO}/g' "${COM_CLOUD[@]}"
mapfile -t COM_ID < <(arquivos_com "$ID_UPSTREAM")
((${#COM_ID[@]})) || falha "$ID_UPSTREAM não aparece no app: o upstream mudou o identificador"
VELHO=$ID_UPSTREAM NOVO=$APP_ID perl -pi -e 's/\Q$ENV{VELHO}\E/$ENV{NOVO}/g' "${COM_ID[@]}"

# 4. tauri.conf.json: nome, versão, id, títulos das janelas, só o esquema borabot, o updater no nosso servidor com a
#    nossa chave (GET /api/desktop/update, que lê a release de DESKTOP_RELEASES_REPO) e os artefatos de update
#    (.app.tar.gz + .sig, assinados com a TAURI_SIGNING_PRIVATE_KEY). O copyright e o NOTICE do upstream ficam.
UPDATER_URL="$SERVIDOR/api/desktop/update?target={{target}}&arch={{arch}}&current={{current_version}}&bundle={{bundle_type}}"
CONF="$D/src-tauri/tauri.conf.json"
jq -e '.plugins.updater.endpoints and .plugins["deep-link"].desktop.schemes and (.app.windows | length == 1)' \
  "$CONF" >/dev/null || falha "tauri.conf.json mudou de forma: updater, deep-link ou janelas"
jq --arg nome "$NOME" --arg versao "$VERSAO" --arg id "$APP_ID" --arg esquema "$ESQUEMA" \
  --arg url "$UPDATER_URL" --arg pubkey "$UPDATER_PUBKEY" '
  .productName = $nome | .version = $versao | .identifier = $id
  | .app.windows |= map(.title = $nome)
  | .plugins["deep-link"].desktop.schemes = [$esquema]
  | .plugins.updater.endpoints = [$url] | .plugins.updater.pubkey = $pubkey
  | .bundle.createUpdaterArtifacts = true
  | .bundle.shortDescription = $nome
' "$CONF" >"$CONF.novo"
mv "$CONF.novo" "$CONF"

# 5. Títulos, tray, menu e os nomes visíveis que estão no código: o nome do app no lugar de "agentes.chat".
trocar src-tauri/src/main_window.rs '.title("agentes.chat")' ".title(\"$NOME\")" 1
trocar src-tauri/src/main_window.rs $'title.starts_with("agentes.chat ·") {\n        "agentes.chat"' \
  $'title.starts_with("'"$NOME"$' ·") {\n        "'"$NOME"'"' 1
trocar src-tauri/src/main_window.rs '{now:x};agentes.chat;' "{now:x};$NOME;" 1
trocar src-tauri/Info.plist '<string>agentes.chat uses' "<string>$NOME uses" 2
trocar src-tauri/src/notch.rs '.title("agentes.chat")' ".title(\"$NOME\")" 1
trocar src-tauri/Cargo.toml 'description = "agentes.chat for' "description = \"$NOME for" 1
trocar src-tauri/src/tray.rs '.tooltip("agentes.chat")' ".tooltip(\"$NOME\")" 2
trocar src-tauri/src/tray.rs '_ => "agentes.chat".into(),' "_ => \"$NOME\".into()," 1
trocar src-tauri/src/tray.rs 'format!("agentes.chat · {said}")' "format!(\"$NOME · {said}\")" 1
trocar src-tauri/src/menus.rs 'server_name(server, "agentes.chat",' "server_name(server, \"$NOME\"," 1
trocar src-tauri/src/graphics.rs 'format!("agentes.chat {version} · {system}")' "format!(\"$NOME {version} · {system}\")" 1
# A página que o navegador mostra quando a volta de um conector chega a este computador sem ninguém esperando
# (oauth_relay.rs, desde a v0.1.30): "cole o endereço no agentes.chat", nos 14 idiomas. O turco declina o nome
# ("agentes.chat'e"; "Bot" pede 'a); os outros 13 levam o nome solto.
trocar src-tauri/src/oauth_relay.rs "agentes.chat'e yapıştır" "$NOME'a yapıştır" 1
achou=$(perl -ne '$n += () = /$ENV{MARCA_SOLTA}/g if /^    \("[a-z]{2}", "/; END { print $n + 0 }' \
  "$D/src-tauri/src/oauth_relay.rs")
[[ $achou == 13 ]] || falha "oauth_relay.rs: \"agentes.chat\" aparece $achou vez(es) nas linhas do NOT_HERE, esperado 13"
NOME=$NOME perl -pi -e 's/$ENV{MARCA_SOLTA}/$ENV{NOME}/g if /^    \("[a-z]{2}", "/' "$D/src-tauri/src/oauth_relay.rs"
trocar src/control/server.ts 'CLOUD_SERVER ? "agentes.chat" :' "CLOUD_SERVER ? \"$NOME\" :" 1
trocar src/control/client.ts '"agentes.chat stopped on this computer"' "\"$NOME stopped on this computer\"" 1
trocar src/layer/first-run/Welcome.tsx $'<BrandFace size="sm" />\n        agentes.chat\n' \
  $'<BrandFace size="sm" />\n        '"$NOME"$'\n' 1
trocar cover.html '<title>agentes.chat</title>' "<title>$NOME</title>" 1
trocar cover.html 'aria-label="agentes.chat">agentes<span>.chat</span>' \
  "aria-label=\"$NOME\">${NOME%%.*}<span>.${NOME#*.}</span>" 1

# 6. Regra de marca nos textos: os do app (todos os idiomas), os de permissão do macOS e os do @agenteschat/i18n que
#    o app embute (apps/desktop/src/i18n/index.ts carrega o pacote inteiro: en, pt-BR e os 12 locales/*.json; os
#    *.source.json são a fonte das traduções e não entram). As linhas das chaves PROTEGIDA ficam como estão.
TEXTOS=("$D"/src/i18n/keys.*.ts "$D"/src/i18n/locales/*.json "$D"/src-tauri/locales/*.lproj/InfoPlist.strings)
mapfile -t TEXTOS_I18N < <(find "$DESTINO/packages/i18n/src/en.ts" "$DESTINO/packages/i18n/src/pt-BR.ts" \
  "$DESTINO/packages/i18n/src/locales" -name '*.ts' -o -name '*.json' ! -name '*.source.json' | sort)
((${#TEXTOS_I18N[@]} == 14)) || falha "@agenteschat/i18n: ${#TEXTOS_I18N[@]} arquivos de texto, esperado 14 (en, pt-BR, 12 locales)"
NOME=$NOME perl -pi -e 's/$ENV{MARCA_SOLTA}/$ENV{NOME}/g unless /$ENV{PROTEGIDA}/' "${TEXTOS[@]}" "${TEXTOS_I18N[@]}"

# 7. Conferências do código-fonte que vai para o app: o código do app (Rust sem os módulos de teste, a interface sem
#    testes nem a pasta dev/, as páginas das janelas) e o CLOUD_SERVER do @agenteschat/client.
fonte_do_app() {
  local f
  while IFS= read -r f; do
    case $f in
      *.rs) perl -ne 'last if /^#\[cfg\(test\)\]/; print "$ARGV:$.: $_"' "$f" ;;
      *) perl -ne 'print "$ARGV:$.: $_"' "$f" ;;
    esac
  done < <(find "$D/src" "$D/src-tauri/src" "$D/src-tauri/capabilities" "$D/src-tauri/locales" "$D/index.html" "$D/cover.html" \
    "$D/src-tauri/tauri.conf.json" "$D/src-tauri/tauri.macos.conf.json" "$D/src-tauri/Info.plist" \
    "$DESTINO/packages/client/src/lib/server.ts" -type f ! -path "$D/src/dev/*" ! -name '*.test.*' \
    \( -name '*.rs' -o -name '*.ts' -o -name '*.tsx' -o -name '*.json' -o -name '*.css' -o -name '*.html' \
    -o -name '*.strings' -o -name '*.plist' \) | sort)
}
FONTE=$(fonte_do_app | sed "s|$DESTINO/||")
SOBRA=$(grep -E 'app\.agentes\.chat|chat\.agentes\.desktop|telemetry\.agentes\.chat' <<<"$FONTE" || true)
[[ -z $SOBRA ]] || falha "endereço ou id do agentes.chat sobrou no app:"$'\n'"$SOBRA"
# Uma contagem "arquivo<TAB>vezes" tem de ser igual à da tabela ($2, colunas arquivo, vezes, motivo): fora dela, ou
# num número diferente, o upstream mudou ali e a decisão precisa ser revista.
conferir_tabela() {
  local contagem=$1 tabela=$2 o_que=$3 permitido
  permitido=$(awk -F'\t' '!/^#/ && NF { print $1 "\t" $2 }' "$tabela" | sort)
  [[ $contagem == "$permitido" ]] ||
    falha "$o_que fora do combinado em desktop/$(basename "$tabela"):"$'\n'"$(diff <(echo "$permitido") <(echo "$contagem") || true)"
}
por_arquivo() { sort | uniq -c | awk '{print $2 "\t" $1}'; }
# O esquema agenteschat (não o nome de pacote @agenteschat/…) só onde desktop/permitidos.tsv diz.
conferir_tabela "$(perl -ne 'print if /(?<!@)agenteschat(?!\/)/' <<<"$FONTE" | cut -d: -f1 | por_arquivo)" \
  "$DESKTOP_DIR/permitidos.tsv" '"agenteschat"'
# "agentes.chat" solto fora de comentário, no código do app, nos textos do @agenteschat/i18n e nos componentes do
# @agenteschat/ui (que entram no bundle), só onde desktop/marca-permitida.tsv diz (cada ocorrência da linha conta).
mapfile -t UI < <(cd "$DESTINO" && find packages/ui/src -type f \( -name '*.ts' -o -name '*.tsx' \) \
  ! -name '*.test.*' ! -name '*.stories.*' | sort)
MARCA_FONTE=$({ echo "$FONTE"; (cd "$DESTINO" && perl -ne 'print "$ARGV:$.: $_"; close ARGV if eof' \
  "${TEXTOS_I18N[@]#"$DESTINO/"}" "${UI[@]}"); } |
  perl -ne 'next unless /^([^:]+):\d+: (.*)$/; my ($f, $t) = ($1, $2); next if $t =~ m{^\s*(?://|/?\*|<!--|\{/\*)};
    my $n = () = $t =~ /$ENV{MARCA_SOLTA}/g; print "$f\n" x $n' | por_arquivo)
conferir_tabela "$MARCA_FONTE" "$DESKTOP_DIR/marca-permitida.tsv" '"agentes.chat" visível'
jq -e --arg id "$APP_ID" --arg nome "$NOME" --arg esquema "$ESQUEMA" --arg url "$UPDATER_URL" \
  --arg pubkey "$UPDATER_PUBKEY" '
  .identifier == $id and .productName == $nome and .plugins.updater.endpoints == [$url]
  and .plugins.updater.pubkey == $pubkey and .bundle.createUpdaterArtifacts == true
  and .plugins["deep-link"].desktop.schemes == [$esquema]' "$CONF" >/dev/null ||
  falha "tauri.conf.json não ficou como esperado"

# 8. Dependências, ícones, figuras do instalador do Windows e fundo do .dmg. O scripts/icons.ts do upstream desenha em
#    pixel o tray e os ícones que a pessoa pode escolher no site (Configurações › Conta › Este aparelho): os do sapo
#    (desktop/gerar-icones.sh) vão por cima, com os nomes que o app_icon.rs e o tray.rs embutem (include_bytes!). O
#    ícone do .app sai do nosso mestre 1024²; o .ico do Windows, do mestre em quadrado arredondado (o -tile).
(cd "$DESTINO" && bun install --frozen-lockfile)
(cd "$D" && bun scripts/icons.ts && bun run tauri icon "$DESKTOP_DIR/assets/icone-1024.png")
pngs_em() { (cd "$1" && printf '%s\n' *.png | LC_ALL=C sort); }
ICONES_APP=$(perl -ne 'print "$1.png\n$1-tile.png\n" while /icon!\("(\w+)"\)/g' "$D/src-tauri/src/app_icon.rs" |
  LC_ALL=C sort)
[[ $ICONES_APP == "$(pngs_em "$DESKTOP_DIR/assets/app-icons")" ]] ||
  falha "app_icon.rs espera outros ícones que desktop/assets/app-icons:"$'\n'"$ICONES_APP"
ICONES_TRAY=$(perl -ne 'print "$1\n" while m{"\.\./icons/tray/([\w-]+\.png)"}g' "$D/src-tauri/src/tray.rs" |
  LC_ALL=C sort)
[[ $ICONES_TRAY == "$(pngs_em "$DESKTOP_DIR/assets/tray")" ]] ||
  falha "tray.rs espera outros ícones que desktop/assets/tray:"$'\n'"$ICONES_TRAY"
cp "$DESKTOP_DIR"/assets/app-icons/*.png "$D/src-tauri/icons/app/"
cp "$DESKTOP_DIR"/assets/tray/*.png "$D/src-tauri/icons/tray/"
# Windows: o icon.ico (executável e instalador) do sapo e as figuras do NSIS que o tauri.windows.conf.json e o
# installer.nsi pedem, no lugar das do scripts/installer-art.ts (o agente em pixel e a palavra agentes.chat).
(cd "$D" && bun run tauri icon "$DESKTOP_DIR/assets/icone-windows-1024.png" -o src-tauri/icons/windows)
mv "$D/src-tauri/icons/windows/icon.ico" "$D/src-tauri/icons/icon.ico"
rm -r "$D/src-tauri/icons/windows"
jq -e '.bundle.windows.nsis | .sidebarImage == "installer/side.bmp" and .headerImage == "installer/header.bmp"
  and .installerIcon == "icons/icon.ico"' "$D/src-tauri/tauri.windows.conf.json" >/dev/null ||
  falha "tauri.windows.conf.json mudou as figuras ou o ícone do instalador"
grep -qF 'side-done.bmp' "$D/src-tauri/installer/installer.nsi" || falha "installer.nsi não usa mais side-done.bmp"
mkdir -p "$D/src-tauri/installer"
cp "$DESKTOP_DIR"/assets/instalador/*.bmp "$D/src-tauri/installer/"
if ((MAC)); then
  mkdir -p "$D/src-tauri/dmg"
  tiffutil -cathidpicheck "$DESKTOP_DIR/assets/background.png" "$DESKTOP_DIR/assets/background@2x.png" \
    -out "$D/src-tauri/dmg/background.tiff"
else
  echo "aplicar.sh: fora do Mac, sem o fundo do .dmg (tiffutil)"
fi

# 9. O typecheck do app pega sintaxe quebrada pela troca de literais e pela regra de marca.
(cd "$D" && bun run typecheck)
echo "PASS $TAG em $DESTINO ($NOME $VERSAO, $APP_ID, servidor $SERVIDOR)"
