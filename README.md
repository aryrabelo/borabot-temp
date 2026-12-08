# borabot-temp

Fonte correspondente do **Bora.Bot** (`https://app.bora.bot` e o app de Mac Bora.Bot), uma versão
modificada do [agentes.chat](https://github.com/agentes-chat/agentes-chat). Não é o agentes.chat oficial
nem tem o endosso da AGENTESCHAT, LLC.

*Corresponding source of Bora.Bot, a modified version of agentes.chat, offered under the GNU AGPL-3.0-only.*

## O que roda

O Bora.Bot é o código do upstream numa tag, sem recompilar o servidor, mais as mudanças deste repositório:

| Parte | Base no upstream | Mudança |
|---|---|---|
| Servidor e web (`app.bora.bot`) | tag `v0.1.29`, commit `ab8d336e8517f49963586a8ac584cacabe4bf5e7`; imagem `ghcr.io/agentes-chat/agentes:0.1.29@sha256:12796b5601065eead6f3620eca5d2c056fb9438234a1aa2b14a30a95d5d21b29` | `marca/` |
| App de Mac Bora.Bot 0.2.0 | `apps/desktop` (com `apps/server` e `packages/*`) da tag `v0.1.28`, commit `456443a7fecfb32b1fbb66f590bcd8fc3f815d22` | `desktop/` |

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
  `connectors/listing.ts` e `connectors/oauth-return.ts`.

O comentário no início de `marca/marca.mjs` descreve cada troca. `marca/env.mjs` confere o ambiente do serviço e
`marca/varredura.mjs` procura referências ao agentes.chat que sobraram na cópia.

## App de Mac

```sh
desktop/aplicar.sh v0.1.28          # monta o apps/desktop da tag numa pasta nova, com a marca e os patches
desktop/construir.sh <pasta>        # build universal (Tauri), assinatura, notarização e conferências
```

`desktop/patches/` traz o que a troca de literais não resolve (servidor fixo, links `borabot://`, sem Tailscale,
relatório de problema desligado, sem o retrato em pixel). A assinatura e a notarização usam a identidade Developer
ID do publicador e a chave do updater dele; sem elas, o `construir.sh` assina ad hoc. O comentário no início de cada
script descreve os passos.

## Licença e atribuição

- GNU AGPL-3.0-only ([LICENSE](./LICENSE)), nos termos do [NOTICE](./NOTICE) do upstream (o da tag `v0.1.29`), sem
  alteração.
- Todos os apps mostram no Sobre: "Based on agentes.chat by AGENTESCHAT, LLC (https://agentes.chat)".
- "agentes", "agentes.chat" e o logo do agentes são marcas da AGENTESCHAT, LLC
  ([TRADEMARKS.md](https://github.com/agentes-chat/agentes-chat/blob/main/TRADEMARKS.md)). O Bora.Bot usa
  nome e logo próprios.
- Modificações: os arquivos de `marca/` e `desktop/`, cada versão com a data no histórico deste repositório.
