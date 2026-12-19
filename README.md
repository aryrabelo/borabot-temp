# borabot-temp

Fonte correspondente do **Bora.Bot** (`https://app.bora.bot` e o app de Mac Bora.Bot), uma versão
modificada do [agentes.chat](https://github.com/agentes-chat/agentes-chat). Não é o agentes.chat oficial
nem tem o endosso da AGENTESCHAT, LLC.

*Corresponding source of Bora.Bot, a modified version of agentes.chat, offered under the GNU AGPL-3.0-only.*

## O que roda

O Bora.Bot é o código do upstream numa tag, sem recompilar o servidor, mais as mudanças deste repositório:

| Parte | Base no upstream | Mudança |
|---|---|---|
| Servidor e web (`app.bora.bot`) | tag `v0.1.31`, commit `5d8907f64740284f4bf8912357130fe7d83496b5`; imagem `ghcr.io/agentes-chat/agentes:0.1.31@sha256:3c61292081484cbce5900579c1b749f4c0c3511fcfc6c865d629ae122b94fde2` | `marca/` |
| App Bora.Bot 0.3.0 (Mac) e 0.3.2 (Windows) | `apps/desktop` (com `apps/server` e `packages/*`) da tag `v0.1.31`, commit `5d8907f64740284f4bf8912357130fe7d83496b5` | `desktop/` |

## Marca (servidor e web)

`marca/marca.mjs` copia os arquivos da imagem acima, troca nome, ícones, textos e tema, e grava a cópia
numa pasta. Roda dentro da própria imagem (ela tem Bun):

```sh
bun /marca/marca.mjs --origem /app --destino /out --nome "Bora.Bot" --url https://app.bora.bot
```

O serviço do app usa `WEB_DIR=/out/web` e monta só leitura, por cima da imagem:

- `/out/email` em `/app/packages/engine/src/email`;
- `/out/server/packages/engine/src/<arquivo>` em `/app/packages/engine/src/<arquivo>`, para cada arquivo da lista
  `SERVIDOR` de `marca/marca.mjs`: `email.ts`, `team-templates.ts`, `connectors/presets.ts`,
  `connectors/listing.ts`, `connectors/oauth-return.ts` e `plugins/installs.ts`.

O comentário no início de `marca/marca.mjs` descreve cada troca. `marca/env.mjs` confere o ambiente do serviço e
`marca/varredura.mjs` procura referências ao agentes.chat que sobraram na cópia.

## App de Mac

```sh
BORABOT_DESKTOP_VERSAO=0.3.2 desktop/aplicar.sh v0.1.31   # monta o apps/desktop da tag numa pasta nova, com a marca e os patches
desktop/construir.sh <pasta>        # build universal (Tauri), assinatura, notarização e conferências
```

O instalador do Windows (NSIS, x64) sai da mesma árvore do `aplicar.sh` pelo workflow
[`.github/workflows/desktop-windows.yml`](./.github/workflows/desktop-windows.yml) (`workflow_dispatch`), sem
assinatura de código e sem o updater.

`desktop/patches/` traz o que a troca de literais não resolve (servidor fixo, links `borabot://`, sem Tailscale,
relatório de problema desligado, sem o retrato em pixel). A assinatura e a notarização usam a identidade Developer
ID do publicador e a chave do updater dele; sem elas, o `construir.sh` assina ad hoc. O comentário no início de cada
script descreve os passos.

## Licença e atribuição

- GNU AGPL-3.0-only ([LICENSE](./LICENSE)), nos termos do [NOTICE](./NOTICE) do upstream (o da tag `v0.1.31`), sem
  alteração.
- Todos os apps mostram no Sobre: "Based on agentes.chat by AGENTESCHAT, LLC (https://agentes.chat)".
- "agentes", "agentes.chat" e o logo do agentes são marcas da AGENTESCHAT, LLC
  ([TRADEMARKS.md](https://github.com/agentes-chat/agentes-chat/blob/main/TRADEMARKS.md)). O Bora.Bot usa
  nome e logo próprios.
- Modificações: os arquivos de `marca/` e `desktop/`, cada versão com a data no histórico deste repositório.
