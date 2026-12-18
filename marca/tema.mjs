// Tema de chat de trabalho (marca/tema.css) sobre o dist da imagem pinada; o marca.mjs chama daqui. README, "Marca".
//
// - O CSS vai como assets/bora-tema-<hash>.css (o nome muda com o conteúdo: /assets/* sai com cache imutável) e entra
//   num <link> logo antes do </body> do index.html: depois de todo CSS do app no documento, inclusive o dos chunks que
//   o Vite põe no fim do <head> ao carregar uma tela, e ganha deles em especificidade igual. O CSP do app
//   (apps/server/src/app.ts, APP_CSP) não restringe style-src.
// - Âncoras: cada classe e cada variável do upstream que o tema.css usa tem de existir no CSS do dist, e cada atributo
//   data-* no CSS ou no JS; a ausência de uma é falha (o upstream renomeou). Variáveis --bora-* são do próprio tema.
// - Padrão sem bolhas (TRECHOS_TEMA): DM e canal abrem em linhas planas (`left`) para quem não
//   escolheu um estilo. Quem escolheu em Configurações fica com o dele (chatLookOf usa a escolha antes do padrão).
// - Sem pixel (TRECHOS_TEMA, com o CSS do tema): o agente da home do Código no modo plano (o avatar, sem os cubos em
//   WebGL), o cursor do agente numa seta lisa, no lugar da seta em grade, e o "Trocar a sua foto" do fim do onboarding
//   abrindo o envio de foto, não o editor do retrato em pixels; na revisão das ferramentas de um conector, o sapo no
//   lugar do agente feliz e os níveis em cor lisa (revisao-sapo, niveis-lisos).
// - Tema claro por padrão, como num chat de trabalho (BOOT_DE -> BOOT_PARA no index.html e os trechos do chunk theme):
//   quem não escolheu abre no claro, não no do sistema. "Sistema" passa a ser guardado ("system" em agentes.theme)
//   para continuar valendo; antes, escolhê-lo apagava a chave, o que agora daria claro.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const TEMA_CSS = fileURLToPath(new URL('./tema.css', import.meta.url));
export const MARCA_TEMA = 'data-marca="tema"';
const PROPRIA = /^--bora-/;

// Trechos de packages/client/src/lib/chat-look.ts, apps/web/src/lib/theme.tsx, apps/web/src/components/code/CodeHomeAgent.tsx,
// apps/web/src/components/browser/AgentCursor.tsx, CelebrateStep.tsx e packages/ui/src/components/ToolPixels.tsx, cada
// um exatamente 1 vez nos .js (como trechosFront).
export const TRECHOS_TEMA = [
  {
    id: 'dm-sem-bolhas',
    fonte: 'packages/client/src/lib/chat-look.ts (chatLookOf: dmStyle ?? DEFAULT_DM_STYLE)',
    padrao: /\.dmStyle\?\?`bubbles`/g,
    troca: () => '.dmStyle??`left`',
  },
  {
    // Desde a v0.1.31 o upstream abre todo canal em bolhas (DEFAULT_CHANNEL_STYLE), sem o caso do workspace pessoal nem
    // o do celular: o canal sem escolha volta às linhas planas, como a DM.
    id: 'canal-sem-bolhas',
    fonte: 'packages/client/src/lib/chat-look.ts (chatLookOf: channelStyle ?? DEFAULT_CHANNEL_STYLE)',
    padrao: /\.channelStyle\?\?`bubbles`/g,
    troca: () => '.channelStyle??`left`',
  },
  {
    id: 'tema-claro-por-padrao',
    fonte: 'apps/web/src/lib/theme.tsx (readPreference: sem escolha salva, "system")',
    arquivo: /^assets\/workspace-[\w-]{8}\.js$/,
    padrao: /return ([\w$]+)===`light`\|\|\1===`dark`\?\1:`system`\}/g,
    troca: (_, e) => `return ${e}===\`light\`||${e}===\`dark\`||${e}===\`system\`?${e}:\`light\`}`,
  },
  {
    id: 'tema-sistema-guardado',
    fonte: 'apps/web/src/lib/theme.tsx (setPreference: "system" apagava a chave)',
    arquivo: /^assets\/workspace-[\w-]{8}\.js$/,
    padrao: /([\w$]+)===`system`\?([\w$]+)\.remove\(([\w$]+)\.theme\):\2\.set\(\3\.theme,\1\)/g,
    troca: (_, e, armazenamento, chaves) => `${armazenamento}.set(${chaves}.theme,${e})`,
  },
  {
    id: 'codigo-agente-plano',
    fonte: 'apps/web/src/components/code/CodeHomeAgent.tsx (CodeHomeAgent: sem voxelView, o modo plano)',
    padrao: /let ([\w$]+)=[\w$]+\([\w$]+,[\w$]+,\{width:[\w$]+,height:[\w$]+,unit:[\w$]+,dither:[\w$]+,rest:[\w$]+\}\);if\(!\1\)\{([\w$]+)\(!0\);return\}/g,
    troca: (original, _vista, plano) => `${plano}(!0);return;${original}`,
  },
  {
    // Desde a v0.1.31 a seta é a grade AGENT_ARROW de 10x17 num <CursorPixels> (um pixel de CSS por célula, o tamanho
    // da seta do sistema) com a classe brw-cur__arrow, que a posiciona e a encolhe no clique: a lisa fica com ela. As
    // marcas do gesto ao lado (cursor de texto, setas da rolagem) continuam em grade.
    id: 'cursor-seta-lisa',
    fonte: 'apps/web/src/components/browser/AgentCursor.tsx (CursorMark: <CursorPixels rows={AGENT_ARROW} className="brw-cur__arrow">)',
    padrao: /\(0,([\w$]+)\.jsx\)\([\w$]+,\{rows:[\w$]+,className:`brw-cur__arrow`\}\)/g,
    troca: (_, jsx) => `(0,${jsx}.jsx)(\`svg\`,{className:\`brw-cur__arrow\`,width:10,height:17,viewBox:\`0 0 10 17\`,role:\`presentation\`,children:(0,${jsx}.jsx)(\`path\`,{className:\`brw-cur__body\`,d:\`${SETA_LISA}\`,style:{stroke:\`var(--site-paper)\`,strokeWidth:1,strokeLinejoin:\`round\`}})})`,
  },
  {
    id: 'foto-sem-retrato-pixel',
    fonte: 'apps/web/src/pages/onboarding/CelebrateStep.tsx ("Trocar a sua foto": setBuilding -> o setUploading do onUploadPhoto)',
    padrao: /icon:`smile`,onClick:\(\)=>([\w$]+)\(!0\)(?=,children:[\w$]+\(`onboarding\.celebrate\.yourPhoto`\)[\s\S]{0,200}?onUploadPhoto:\(\)=>\{\1\(!1\),([\w$]+)\(!0\)\})/g,
    troca: (_, _editor, envio) => `icon:\`smile\`,onClick:()=>${envio}(!0)`,
  },
  {
    // W26: o agente feliz do fim da revisão das ferramentas de um conector vira o sapo (/favicon.svg) num <img> com a
    // classe e o ref do canvas: o useCanvas não acha getContext e não desenha. Host registrado: o canvas.
    id: 'revisao-sapo',
    fonte: 'packages/ui/src/components/ToolPixels.tsx (HappyAgent: <canvas class="ac-toolpx-agent">)',
    arquivo: /^assets\/ConnectFlow-[\w-]{8}\.js$/,
    padrao: /(([\w$]+)=[\w$]+\(`ac-toolpx-agent`,[\w$]+\)[\s\S]{0,120}?)\(0,([\w$]+)\.jsx\)\(`canvas`,\{ref:([\w$]+),className:\2,width:([\w$]+),height:\5\}\)/g,
    troca: (_, antes, classe, jsx, ref, lado) => `${antes}(document.documentElement.hasAttribute(\`data-host\`)?(0,${jsx}.jsx)(\`canvas\`,{ref:${ref},className:${classe},width:${lado},height:${lado}}):(0,${jsx}.jsx)(\`img\`,{ref:${ref},className:${classe},src:\`/favicon.svg\`,alt:\`\`,width:${lado},height:${lado}}))`,
  },
  {
    // ...e os blocos de nível (a barra de proporção, os quadradinhos de cada assunto e a legenda) ficam numa cor lisa, o
    // primeiro tom do nível (o do agente em só consulta e muda coisas, a tinta em pede aprovação), no lugar do pontilhado;
    // os quadradinhos de 6 px ganham cantos redondos, a barra e a legenda os arredonda o tema.css. Desligada (o contorno)
    // fica. Host registrado: o pontilhado.
    id: 'niveis-lisos',
    fonte: 'packages/ui/src/components/ToolPixels.tsx (ditherRect)',
    arquivo: /^assets\/ConnectFlow-[\w-]{8}\.js$/,
    padrao: /(function [\w$]+\(([\w$]+),([\w$]+),([\w$]+),([\w$]+),([\w$]+),([\w$]+)\)\{)(for\(let ([\w$]+)=0;\9<\6;\9\+\+\)for\(let ([\w$]+)=0;\10<\5;\10\+\+\)\2\.fillStyle=\.78-\.56\*)/g,
    troca: (_, inicio, g, x, y, largura, altura, tons, laco) => `${inicio}if(!document.documentElement.hasAttribute(\`data-host\`)){${g}.fillStyle=${tons}[0];${largura}===${altura}&&${largura}>4?(${g}.beginPath(),${g}.roundRect(${x},${y},${largura},${altura},${largura}/4),${g}.fill()):${g}.fillRect(${x},${y},${largura},${altura});return}${laco}`,
  },
];
// A seta do cursor do agente, no viewBox 10x17 da de grade (ponta no canto de cima), com a borda clara dela no stroke.
export const SETA_LISA = 'M.6 .6V13.4L3.3 10.9L5.9 16.4L7.9 15.5L5.4 10.2H9.4Z';

export async function lerTema(caminho = TEMA_CSS) {
  const bytes = await readFile(caminho);
  const hash = createHash('sha256').update(bytes).digest('base64url').slice(0, 8);
  return { bytes, css: bytes.toString('utf8'), arquivo: `assets/bora-tema-${hash}.css` };
}

// O que o tema usa do upstream: classes e atributos dos seletores, variáveis lidas ou escritas.
export function ancorasTema(css) {
  const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const seletores = semComentarios.replace(/\{[^{}]*\}/g, '{}');
  const unicos = (lista) => [...new Set(lista)].sort();
  return {
    classes: unicos([...seletores.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((m) => m[1])),
    atributos: unicos([...seletores.matchAll(/\[(data-[\w-]+)/g)].map((m) => m[1])),
    variaveis: unicos([...semComentarios.matchAll(/(--[\w-]+)/g)].map((m) => m[1]).filter((v) => !PROPRIA.test(v))),
  };
}

// Conjuntos do que falta achar; riscarAncoras tira o que aparece em cada arquivo do dist.
export function pendentesTema(css) {
  const { classes, atributos, variaveis } = ancorasTema(css);
  return { classes: new Set(classes), atributos: new Set(atributos), variaveis: new Set(variaveis), total: classes.length + atributos.length + variaveis.length };
}

const fimDeNome = /[\w-]/;
function contem(texto, nome) {
  for (let i = texto.indexOf(nome); i !== -1; i = texto.indexOf(nome, i + 1)) {
    if (!fimDeNome.test(texto[i + nome.length] ?? '')) return true;
  }
  return false;
}

export function riscarAncoras(pendentes, texto, ehCss) {
  if (ehCss) {
    for (const classe of pendentes.classes) if (contem(texto, `.${classe}`)) pendentes.classes.delete(classe);
    for (const variavel of pendentes.variaveis) if (contem(texto, variavel)) pendentes.variaveis.delete(variavel);
  }
  for (const atributo of pendentes.atributos) if (contem(texto, atributo)) pendentes.atributos.delete(atributo);
}

export function faltasTema(pendentes) {
  return [
    ...[...pendentes.classes].map((c) => `classe .${c}`),
    ...[...pendentes.variaveis].map((v) => `variável ${v}`),
    ...[...pendentes.atributos].map((a) => `atributo ${a}`),
  ];
}

// O script de boot do index.html (antes do app) que escolhe o data-theme: sem escolha salva seguia o sistema.
export const BOOT_DE = 'if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";';
export const BOOT_PARA = 'if (t === "system") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; else if (t !== "dark") t = "light";';

// O <link> de uma folha (marcada por `marca`) antes do único </body>; ligarTema é o do tema.
export function ligarFolha(html, href, marca) {
  if (html.includes(marca)) return { html, estado: 'já presente' };
  const corpos = html.split('</body>').length - 1;
  if (corpos !== 1) return { html, estado: `${corpos} </body>, esperado 1` };
  return { html: html.replace('</body>', () => `  <link rel="stylesheet" href="/${href}" ${marca} />\n  </body>`), estado: 'ligado' };
}

// O <link> do tema e o boot no claro por padrão (BOOT_DE exatamente 1 vez).
export function ligarTema(html, href) {
  const ligado = ligarFolha(html, href, MARCA_TEMA);
  if (ligado.estado !== 'ligado') return ligado;
  const boots = html.split(BOOT_DE).length - 1;
  if (boots !== 1) return { html, estado: `boot do tema achado ${boots} vezes, esperado 1` };
  return { html: ligado.html.replace(BOOT_DE, () => BOOT_PARA), estado: 'ligado' };
}
