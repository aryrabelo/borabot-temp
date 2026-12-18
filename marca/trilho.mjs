// Trilho de workspaces (como o do Slack) e ícone = logo do workspace; o marca.mjs chama daqui. README, "Marca".
//
// - Um script e uma folha próprios, sem trocar o bundle: assets/bora-trilho-<hash>.js (as funções puras daqui na frente
//   de marca/trilho.js, numa função só) e assets/bora-trilho-<hash>.css, ligados antes do </body> do index.html. O
//   script é clássico, então roda antes do módulo do app (deferred): os embrulhos de fetch e de history pegam tudo. O
//   CSP do app (apps/server/src/app.ts, APP_CSP) não restringe script-src nem style-src.
// - Dados do próprio app, mesma origem: GET /api/app/me (workspaces, logo, quem pode criar) e /api/app/me/unread (não
//   lidas de cada um). O script lê os dois ao entrar num /org/<id> e lê junto cada resposta que o app recebe deles e
//   do .../notifications/count (embrulho do fetch): o evento org.look (logo trocado) faz o app ler o /me de novo, e o
//   trilho e a aba mudam na hora. As não lidas dos outros workspaces voltam a ser lidas a cada 60 s com a aba visível
//   e ao focar a janela.
// - Trocar de workspace: history.pushState para /org/<id>, que o roteador do app (TanStack, que embrulha o pushState)
//   segue como o menu do workspace (navigate to /org/$orgId). O "+" é o "Adicionar workspace" do app do Mac (ADR 0154)
//   e, no navegador, o "Novo workspace" (/onboarding) para quem pode criar (canCreateWorkspace).
// - Aba: o <link rel="icon"> mostra o logo do workspace aberto, desenhado numa placa (as de packages/ui/src/org-logo.ts),
//   por cima do ícone que a pessoa escolheu (decisão do Ary, 2026-12-11). O app regrava o href (lib/app-icon.ts show):
//   um MutationObserver devolve o logo e guarda o do app, que volta num workspace sem logo.
// - Dock do app do Mac: o mesmo logo, pelo thisMac.appIcon que o app já tem (ADR 0179), como um "agente" de id
//   ID_LOGO com as figuras desenhadas aqui (Dock 512 no squircle do macOS, janela 256). Sem recompilar o app. Num
//   workspace sem logo volta o ícone que a pessoa tinha (o id guardado; um agente escolhido vira o ícone padrão).
// - Âncoras (ancorasTrilho): o que o CSS usa do upstream (classes, atributos data-*, variáveis; os nomes bora-* são
//   nossos) e os textos que o script espera no JS do dist (TEXTOS_ANCORA); a ausência de um é falha.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ancorasTema, riscarAncoras } from './tema.mjs';

export const TRILHO_JS = fileURLToPath(new URL('./trilho.js', import.meta.url));
export const TRILHO_CSS = fileURLToPath(new URL('./trilho.css', import.meta.url));
export const MARCA_TRILHO = 'data-marca="trilho"';
// O id do "agente" que o app do Mac guarda quando o ícone é o logo de um workspace (thisMac.appIcon).
export const ID_LOGO = 'bora-logo';
// O ícone que o web e o app do Mac trazem (DEFAULT_APP_ICON, packages/client/src/lib/app-icons.ts).
export const ICONE_PADRAO = 'night';
// A marca de um workspace sem logo (o LogoMark do upstream vira o sapo, trechosFront).
export const MARCA_PADRAO = '/favicon.svg';
export const TEXTOS = {
  'pt-BR': { trilho: 'Workspaces', naoLidas: '{nome}, {n} não lidas', adicionar: 'Adicionar workspace', novo: 'Novo workspace' },
  en: { trilho: 'Workspaces', naoLidas: '{nome}, {n} unread', adicionar: 'Add workspace', novo: 'New workspace' },
};
// O que o script usa do JS do dist: as rotas que lê, o sufixo da tinta clara do logo, a ponte do app do Mac e o lado
// do tooltip do app.
export const TEXTOS_ANCORA = ['`/api/app/me`', '/api/app/me/unread', '/notifications/count', '#ink=light', '__agentesDesktop', 'this_mac', '__TSR_index', 'data-tip-side'];

// O id do workspace aberto, do caminho (/org/<id>/...); null fora dele.
export function orgDaRota(caminho) {
  const achado = /^\/org\/([A-Za-z0-9_-]{1,64})(?:\/|$)/.exec(caminho);
  return achado ? achado[1] : null;
}

// Os workspaces do trilho, na ordem do /me, menos os que a pessoa ainda está criando (settingUp: dona e com onboarding),
// que o app não abre. O aberto não mostra contagem.
export function itensDoTrilho(organizacoes, contagens, atual) {
  const naoLidas = new Map((contagens ?? []).map((c) => [c.orgId, c.unread]));
  return (organizacoes ?? [])
    .filter((o) => !(o.role === 'owner' && o.onboarding !== undefined))
    .map((o) => ({ id: o.id, nome: o.name, logo: o.logo || null, atual: o.id === atual, naoLidas: o.id === atual ? 0 : (naoLidas.get(o.id) ?? 0) }));
}

export function rotuloContagem(n) {
  return n > 99 ? '99+' : n > 0 ? String(n) : '';
}

// Logo de tinta clara (PNG transparente feito para fundo escuro): o servidor põe #ink=light no fim do endereço.
export function tintaClara(logo) {
  return typeof logo === 'string' && logo.endsWith('#ink=light');
}

// A placa atrás do logo, as cores de LOGO_PLATES do upstream: branca para tinta escura, quase preta para a clara.
export function placaDoLogo(logo) {
  return tintaClara(logo) ? '#1c1c1b' : '#ffffff';
}

// O logo inteiro (contain), centrado numa caixa quadrada de `lado` a partir de `margem`.
export function encaixe(largura, altura, margem, lado) {
  const escala = Math.min(lado / largura, lado / altura);
  const w = largura * escala;
  const h = altura * escala;
  return { x: margem + (lado - w) / 2, y: margem + (lado - h) / 2, w, h };
}

// O pedido ao app do Mac (thisMac.appIcon): o logo como o agente ID_LOGO com as figuras (PNG em base64); sem logo, o
// ícone que a pessoa tinha.
export function pedidoDoIcone(org, figuras, iconeProprio) {
  if (!org?.logo || !figuras) return { kind: 'appIcon', icon: iconeProprio || ICONE_PADRAO };
  const nome = String(org.name ?? '').trim();
  return {
    kind: 'appIcon',
    agent: { orgId: org.id, id: ID_LOGO, name: [...(nome || 'Workspace')].slice(0, 80).join(''), look: {}, dock: figuras.dock, window: figuras.window },
  };
}

// Na ordem em que entram no script, com as constantes de que dependem.
export const PUROS = [orgDaRota, itensDoTrilho, rotuloContagem, tintaClara, placaDoLogo, encaixe, pedidoDoIcone];

export function montarScript(corpo) {
  const constantes = { ID_LOGO, ICONE_PADRAO, MARCA_PADRAO, TEXTOS };
  return [
    '/* Bora.Bot: trilho de workspaces e ícone = logo do workspace (marca/trilho.mjs). */',
    '(function () {',
    "'use strict';",
    ...Object.entries(constantes).map(([nome, valor]) => `const ${nome} = ${JSON.stringify(valor)};`),
    ...PUROS.map((funcao) => funcao.toString()),
    corpo.trim(),
    '})();',
    '',
  ].join('\n');
}

const hash = (bytes) => createHash('sha256').update(bytes).digest('base64url').slice(0, 8);

export async function lerTrilho({ js = TRILHO_JS, css = TRILHO_CSS } = {}) {
  const script = Buffer.from(montarScript(await readFile(js, 'utf8')), 'utf8');
  const folha = await readFile(css);
  return {
    script: { bytes: script, arquivo: `assets/bora-trilho-${hash(script)}.js` },
    folha: { bytes: folha, css: folha.toString('utf8'), arquivo: `assets/bora-trilho-${hash(folha)}.css` },
  };
}

// O <script> clássico (sem defer: roda antes do módulo do app) antes do único </body>.
export function ligarScript(html, href, marca) {
  if (html.includes(`<script src="/${href}"`)) return { html, estado: 'já presente' };
  const corpos = html.split('</body>').length - 1;
  if (corpos !== 1) return { html, estado: `${corpos} </body>, esperado 1` };
  return { html: html.replace('</body>', () => `  <script src="/${href}" ${marca}></script>\n  </body>`), estado: 'ligado' };
}

// O que falta achar no dist: as âncoras do CSS (menos as nossas, bora-*) e TEXTOS_ANCORA nos .js.
export function pendentesTrilho(css) {
  const { classes, atributos, variaveis } = ancorasTema(css);
  return {
    classes: new Set(classes.filter((c) => !c.startsWith('bora-'))),
    atributos: new Set(atributos.filter((a) => !a.startsWith('data-bora-'))),
    variaveis: new Set(variaveis),
    textos: new Set(TEXTOS_ANCORA),
  };
}

export function riscarTrilho(pendentes, texto, ehCss) {
  riscarAncoras(pendentes, texto, ehCss);
  if (!ehCss) for (const trecho of pendentes.textos) if (texto.includes(trecho)) pendentes.textos.delete(trecho);
}

export function faltasTrilho(pendentes) {
  return [
    ...[...pendentes.classes].map((c) => `classe .${c}`),
    ...[...pendentes.variaveis].map((v) => `variável ${v}`),
    ...[...pendentes.atributos].map((a) => `atributo ${a}`),
    ...[...pendentes.textos].map((t) => `texto ${t} no JS`),
  ];
}
