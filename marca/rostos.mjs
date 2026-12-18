// Rostos dos agentes (marca/rostos/*.webp, estilo feltro) no lugar do boneco em pixels; o marca.mjs chama daqui.
// README, "Marca".
//
// - Qual rosto: no navegador, pelo nome do agente (minúsculo, sem acento) e, sem nome conhecido, pelo acessório da
//   aparência (appearance.accessory); senão, o genérico. ROSTO_POR_NOME e ROSTO_POR_ACESSORIO são a fonte: a função
//   injetada no chunk (funcaoRosto) é gerada deles. Os nomes são os dos modelos do upstream (o braço direito Lodi e os
//   agentes dos times de empresa e pessoal); renomeado por um admin, o agente cai no acessório.
// - Trechos (TRECHOS_ROSTOS), no chunk do Avatar de @agenteschat/ui, fora de host registrado (data-host): o
//   <span class="ac-avatar"> ganha data-rosto=<rosto> quando é agente (o canvas continua lá e o CSS o esconde); a pessoa
//   com retrato em pixels (foto com #px=, ADR 0166 do upstream) mostra as iniciais. Foto de verdade fica como está.
// - Estado vazio com agente ("Tudo em dia"): o adesivo em pixels some pelo CSS e o rosto ROSTO_VAZIO entra no lugar.
// - Sapo-figurinha (FIGURINHAS): no lugar do adesivo em pixels da página não encontrada, da tela de erro (com a gota) e
//   da busca de conectores sem resultado, só pelo CSS. São composições do sapo-mestre (rascunho sem IA, 2026-11-30),
//   gravadas uma vez em marca/rostos/ a 224 px (o dobro dos 112 da tela).
// - Onda 4 (2026-12-11), mais trechos que usam rostos/: o computador liso (W14, W31), o rosto de feltro no ícone do app
//   com o agente (W16), na autonomia da missão (W25) e na figurinha do agente (W9). As artes (recortes e computadores) são
//   de marca/gerar-icones.sh, em PNG.
// - CSS: marca/rostos.css mais uma regra por rosto (a imagem), como assets/bora-rostos-<hash>.css, num <link> antes do
//   </body> do index.html, depois do tema; funciona com e sem o tema (--sem-tema). As imagens vão para rostos/<rosto>.webp
//   no dist (servidas em /rostos/<rosto>.webp, sem .br/.gz: webp já é comprimido). O CSP do app não restringe img-src.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROSTOS_CSS = fileURLToPath(new URL('./rostos.css', import.meta.url));
export const PASTA_ROSTOS = fileURLToPath(new URL('./rostos/', import.meta.url));
export const MARCA_ROSTOS = 'data-marca="rostos"';
// Onde as imagens ficam no dist, e o caminho público delas.
export const DIR_ROSTOS = 'rostos';
export const ROSTO_GENERICO = 'generico';
export const ROSTOS = ['braco-direito', 'conteudo', 'vendas', 'atendimento', 'financas', 'operacoes', 'desenvolvimento', ROSTO_GENERICO];
// O rosto dos estados vazios: o adesivo não sabe de que agente é, e o Lodi é quem avisa.
export const ROSTO_VAZIO = 'braco-direito';
// O sapo-figurinha: o neutro (404, busca vazia) e o com a gota de suor (erro).
export const FIGURINHA = 'sapo-figurinha';
export const FIGURINHA_ERRO = 'sapo-figurinha-gota';
export const FIGURINHAS = [FIGURINHA, FIGURINHA_ERRO];
// Recortes (marca/gerar-icones.sh): o rosto sem o preto do fundo, em rostos/<rosto>-recorte.png, para ir sobre outro
// fundo (o ícone do app com o agente, a autonomia da missão).
export const recorte = (rosto) => `${rosto}-recorte`;
// Computadores lisos (marca/gerar-icones.sh) no lugar do retrato em pixels do ComputerPortrait, em
// rostos/computador-<tipo>-<estado>.png; o valor é a proporção (largura/altura) da arte, que dá a largura da caixa.
// Os celulares (android, iphone) ficam no canvas.
export const COMPUTADORES = { mac: 576 / 400, windows: 496 / 448, linux: 496 / 672 };
export const ESTADOS_COMPUTADOR = ['online', 'paused', 'offline'];
export const computador = (tipo, estado) => `computador-${tipo}-${estado}`;
// As imagens em PNG de rostos/ (os rostos e o sapo-figurinha são webp).
export const IMAGENS_PNG = [...ROSTOS.map(recorte), ...Object.keys(COMPUTADORES).flatMap((tipo) => ESTADOS_COMPUTADOR.map((estado) => computador(tipo, estado)))];

// Primeiro pelo nome: o braço direito e os agentes do time de empresa; do time pessoal, só os de papel parecido
// (duda, as contas; rui, o atendimento); e o Atlas da trupe do onboarding e dos e-mails (papel ops), que sem o nome caía
// no acessório (antenna, desenvolvimento) e repetia a Ada na mesma fileira.
export const ROSTO_POR_NOME = {
  lodi: 'braco-direito',
  lia: 'conteudo',
  theo: 'vendas',
  iara: 'atendimento',
  bia: 'atendimento',
  rui: 'atendimento',
  caio: 'financas',
  duda: 'financas',
  nina: 'operacoes',
  otto: 'operacoes',
  atlas: 'operacoes',
  ada: 'desenvolvimento',
};
// Depois pelo acessório (o enum do upstream: none hat cap headphones bow crown antenna headset beanie party flower
// scarf); none e party caem no genérico.
export const ROSTO_POR_ACESSORIO = {
  crown: 'braco-direito',
  bow: 'conteudo',
  cap: 'vendas',
  headset: 'atendimento',
  flower: 'atendimento',
  hat: 'financas',
  beanie: 'operacoes',
  scarf: 'operacoes',
  headphones: 'desenvolvimento',
  antenna: 'desenvolvimento',
};

// A função (nome, acessório) => rosto, como expressão JS para o chunk compilado. Object.hasOwn: um nome como
// "constructor" não acha nada do protótipo.
export function funcaoRosto() {
  return `((n,a)=>{let r=${JSON.stringify(ROSTO_POR_NOME)},c=${JSON.stringify(ROSTO_POR_ACESSORIO)},k=String(n??\`\`).normalize(\`NFD\`).replace(/[\\u0300-\\u036f]/g,\`\`).trim().toLowerCase();return Object.hasOwn(r,k)?r[k]:Object.hasOwn(c,a??\`\`)?c[a]:\`${ROSTO_GENERICO}\`})`;
}

// O rosto (nome, acessório) fora de host registrado; num host, undefined (fica o desenho do upstream).
const rostoForaDoHost = (nome, acessorio) => `(document.documentElement.hasAttribute(\`data-host\`)?void 0:${funcaoRosto()}(${nome},${acessorio}))`;
// A aparência com o nome do agente junto (o AgentSticker e o ícone do app só recebem a aparência). O campo a mais não
// muda o desenho do upstream, que lê color, eyes e accessory um a um.
const comNome = (aparencia, nome) => `{...${aparencia},name:${nome}}`;

// Trechos, cada um exatamente 1 vez nos .js (como trechosFront).
// Avatar (packages/ui/src/components/Avatar.tsx). Grupos: o acessório já filtrado (data-accessory), se é agente, a
// aparência, o jsx e o nome. O valor entra no props do <span> memoizado; o memo refaz quando muda o filho (o AgentBody,
// que depende do nome e da aparência), então o data-rosto acompanha nome e acessório.
export const TRECHOS_ROSTOS = [
  {
    id: 'rosto-do-agente',
    fonte: 'packages/ui/src/components/Avatar.tsx (Avatar: o <span> com data-kind, data-state, data-accessory)',
    padrao: /(([\w$]+)=([\w$]+)&&([\w$]+)\?\.accessory&&\4\.accessory!==`none`\?\4\.accessory:void 0,[\s\S]{0,600}?\(0,([\w$]+)\.jsx\)\([\w$]+,\{appearance:\4,state:[\w$]+,expression:[\w$]+,name:([\w$]+),[\s\S]{0,1500}?\(0,\5\.jsxs\)\(`span`,\{className:[\w$]+,\.\.\.[\w$]+,"data-kind":[\w$]+,"data-state":[\w$]+,"data-speaking":[\w$]+,"data-accessory":\2,)(?="data-eyes":)/g,
    troca: (_, antes, _acessorio, agente, aparencia, _jsx, nome) => `${antes}"data-rosto":${agente}&&!document.documentElement.hasAttribute(\`data-host\`)?${funcaoRosto()}(${nome},${aparencia}?.accessory):void 0,`,
  },
  {
    id: 'retrato-da-pessoa',
    fonte: 'packages/ui/src/components/Avatar.tsx (Avatar: PersonPortrait, a foto ou as iniciais)',
    padrao: /([\w$]+)\?\(0,([\w$]+)\.jsx\)\(([\w$]+),\{recipe:\1\}\):([\w$]+)\?\(0,\2\.jsx\)\(`img`,\{src:\4,(alt:``,loading:`lazy`,decoding:`async`)\}\):\(0,\2\.jsx\)\(`span`,\{className:`ac-avatar__initials`,children:(([\w$]+)\?[\w$]+\(([\w$]+)\):\8)\}\)/g,
    troca: (_, retrato, jsx, portrait, foto, imagem, iniciais) => `${retrato}&&document.documentElement.hasAttribute(\`data-host\`)?(0,${jsx}.jsx)(${portrait},{recipe:${retrato}}):${foto}&&!${retrato}?(0,${jsx}.jsx)(\`img\`,{src:${foto},${imagem}}):(0,${jsx}.jsx)(\`span\`,{className:\`ac-avatar__initials\`,children:${iniciais}})`,
  },
  {
    // W14 e W31: o computador (Mac, Windows, Linux) vira a arte lisa de rostos/, num <img> com a classe, os data-* e o
    // rótulo do canvas; a caixa fica da altura pedida (48, 96 ou 144) e da largura da arte, e a arte ocupa a caixa
    // (--art-top e --art-bottom zerados). Sem o ref, o laço de desenho do canvas não começa. Estado fora dos três:
    // desligado, como no upstream. Os celulares e o host registrado ficam no canvas.
    id: 'computador-liso',
    fonte: 'packages/ui/src/components/Computer.tsx (ComputerPortrait: o <canvas class="ac-computer">)',
    arquivo: /^assets\/Computer-[\w-]{8}\.js$/,
    padrao: /\(0,([\w$]+)\.jsx\)\(`canvas`,\{ref:[\w$]+,className:([\w$]+)\(`ac-computer`,([\w$]+)\),width:[\w$]+,height:48,style:\{width:[\w$]+\*([\w$]+)\/48,height:\4,imageRendering:`pixelated`,"--art-top":`\$\{[^`]*`,"--art-bottom":`\$\{[^`]*`\},"data-kind":([\w$]+),"data-state":([\w$]+),role:([\w$]+)\?`img`:void 0,"aria-label":\7,"aria-hidden":!\7\|\|void 0\}\)/g,
    troca: (original, jsx, cx, classe, tamanho, tipo, estado, rotulo) => {
      const proporcao = JSON.stringify(COMPUTADORES);
      const arquivo = `\`/${DIR_ROSTOS}/computador-\${${tipo}}-\${${estado}===\`online\`||${estado}===\`paused\`?${estado}:\`offline\`}.png\``;
      return `(!document.documentElement.hasAttribute(\`data-host\`)&&Object.hasOwn(${proporcao},${tipo})?(0,${jsx}.jsx)(\`img\`,{src:${arquivo},alt:${rotulo}??\`\`,className:${cx}(\`ac-computer\`,${classe}),style:{width:Math.round(${tamanho}*${proporcao}[${tipo}]),height:${tamanho},"--art-top":\`0px\`,"--art-bottom":\`0px\`},"data-kind":${tipo},"data-state":${estado},role:${rotulo}?\`img\`:void 0,"aria-label":${rotulo},"aria-hidden":!${rotulo}||void 0}):${original})`;
    },
  },
  {
    // W16: o agente como ícone do app (Dock, janelas, seletor e linha do perfil) é o rosto de feltro recortado sobre o
    // céu da noite (/app-icons/night-sky.png, já desenhado antes), no lugar do agente em pixels: 130/160 do lado,
    // encostado embaixo, como o rascunho aprovado. O rosto é o do avatar (nome, senão acessório; o nome vem na aparência
    // pelos trechos icone-agente-nome-*). Imagem que não carrega deixa só o céu.
    id: 'icone-agente-rosto',
    fonte: 'apps/web/src/lib/agent-app-icon.ts (scene: o céu, depois drawAgent; desde a v0.1.31 no chunk workspace)',
    arquivo: /^assets\/workspace-[\w-]{8}\.js$/,
    padrao: /(async function [\w$]+\(([\w$]+),([\w$]+)\)\{let ([\w$]+)=[\w$]+\(\2\),([\w$]+)=\4\.getContext\(`2d`\);if\(!\5\)return \4;\5\.imageSmoothingEnabled=!1;let [\w$]+=await [\w$]+\(\);[^;]*;)(?=let [\w$]+=\2\/1024,[\w$]+=\3\.accessory&&)/g,
    troca: (_, inicio, lado, aparencia, quadro, g) => {
      const rosto = `${funcaoRosto()}(${aparencia}.name,${aparencia}.accessory)`;
      return `${inicio}if(!document.documentElement.hasAttribute(\`data-host\`)){let $rosto=await new Promise($ok=>{let $img=new Image;$img.onload=()=>$ok($img),$img.onerror=()=>$ok(null),$img.src=\`/${DIR_ROSTOS}/\${${rosto}}-recorte.png\`});return $rosto&&(${g}.imageSmoothingEnabled=!0,${g}.drawImage($rosto,${lado}*15/160,${lado}*30/160,${lado}*130/160,${lado}*130/160)),${quadro}}`;
    },
  },
  {
    // ...as imagens que o app de computador guarda (Dock e janelas) saem do mesmo desenho, com o nome...
    id: 'icone-agente-nome-app',
    fonte: 'apps/web/src/lib/agent-app-icon.ts (pickAppIcon: agentDesktopPictures(agent.look))',
    arquivo: /^assets\/workspace-[\w-]{8}\.js$/,
    padrao: /\{agent:\{\.\.\.([\w$]+)\.agent,\.\.\.await ([\w$]+)\(\1\.agent\.look\)\}\}/g,
    troca: (_, escolha, desenhar) => `{agent:{...${escolha}.agent,...await ${desenhar}(${comNome(`${escolha}.agent.look`, `${escolha}.agent.name`)})}}`,
  },
  {
    // ...a aba fica com o sapo (/favicon.ico), no lugar do agente em pixels de 16 e 32 px...
    id: 'icone-agente-favicon-sapo',
    fonte: 'apps/web/src/lib/agent-app-icon.ts (applyAppIcon: agentFavicon(agent.look) || iconFavicon(DEFAULT))',
    arquivo: /^assets\/workspace-[\w-]{8}\.js$/,
    padrao: /:([\w$]+)\(([\w$]+)\.agent\.look\)\|\|([\w$]+)\(([\w$]+)\)/g,
    troca: (_, favicon, escolha, doIcone, padrao) => `:(document.documentElement.hasAttribute(\`data-host\`)&&${favicon}(${escolha}.agent.look))||${doIcone}(${padrao})`,
  },
  {
    // ...e o seletor e a linha do perfil desenham com o nome: AgentIconPicture ganha a prop name...
    id: 'icone-agente-nome-figura',
    fonte: 'apps/web/src/components/AppIconPicker.tsx (AgentIconPicture: agentIconPicture(look))',
    arquivo: /^assets\/AppIconPicker-[\w-]{8}\.js$/,
    padrao: /(function [\w$]+\(([\w$]+)\)\{let [\w$]+=\(0,[\w$]+\.c\)\(\d+\),\{look:([\w$]+),className:([\w$]+)\}=\2,)([\s\S]{0,300}?)([\w$]+)\(\3\)\.then\(/g,
    troca: (_, inicio, _props, aparencia, classe, meio, desenhar) => `${inicio.replace(`{look:${aparencia},className:${classe}}`, () => `{look:${aparencia},className:${classe},name:$nome}`)}${meio}${desenhar}(${comNome(aparencia, '$nome')}).then(`,
  },
  {
    // ...que a linha do perfil (o ícone escolhido)...
    id: 'icone-agente-nome-linha',
    fonte: 'apps/web/src/components/AppIconPicker.tsx (AppIconPicture: <AgentIconPicture look={pick.agent.look}>)',
    arquivo: /^assets\/AppIconPicker-[\w-]{8}\.js$/,
    padrao: /(\(0,[\w$]+\.jsx\)\([\w$]+,\{look:([\w$]+)\.agent\.look),(className:[\w$]+\}\))/g,
    troca: (_, antes, escolha, depois) => `${antes},name:${escolha}.agent.name,${depois}`,
  },
  {
    // ...e cada agente do diálogo "Ícone do app" passam.
    id: 'icone-agente-nome-seletor',
    fonte: 'apps/web/src/components/AppIconPicker.tsx (AppIconDialog: <AgentIconPicture look={look}> de cada agente)',
    arquivo: /^assets\/AppIconPicker-[\w-]{8}\.js$/,
    padrao: /(\(0,([\w$]+)\.jsx\)\([\w$]+,\{look:[\w$]+)(\}\),\(0,\2\.jsx\)\(`span`,\{className:`app-icons__agent-name`,children:([\w$]+)\.name\}\))/g,
    troca: (_, antes, _jsx, depois, agente) => `${antes},name:${agente}.name${depois}`,
  },
  {
    // W25: nas Configurações da missão, cada modo de autonomia mostra o rosto do agente da missão (o nome é o do
    // executor `agent`) num <span class="ac-autonomy">, sem o canvas animado; o CSS de rostos.css põe o recorte num
    // círculo lilás e o selo de linha do modo (data-kind: always, low_risk_auto, never). Host registrado: o original.
    id: 'autonomia-rosto',
    fonte: 'apps/web/src/components/missions/MissionSettings.tsx (Autonomia: leading <AutonomyPixels kind color eyes alive>)',
    arquivo: /^assets\/ChannelPage-[\w-]{8}\.js$/,
    padrao: /([\w$]+=[\w$]+=>[\w$]+===`agent`\?([\w$]+):[\w$]+\([\w$]+===`codex`\?[\s\S]{0,3000}?leading:)(\(0,([\w$]+)\.jsx\)\([\w$]+,\{kind:([\w$]+),color:([\w$]+)\?\.color,eyes:\6\?\.eyes,alive:(\5===[\w$]+)\}\))/g,
    troca: (_, antes, nome, original, jsx, modo, aparencia, vivo) => `${antes}document.documentElement.hasAttribute(\`data-host\`)?${original}:(0,${jsx}.jsx)(\`span\`,{className:\`ac-autonomy\`,"data-kind":${modo},"data-alive":${vivo}||void 0,"data-rosto":${funcaoRosto()}(${nome},${aparencia}?.accessory),style:{width:44,height:44},"aria-hidden":\`true\`})`,
  },
  {
    // W9: a figurinha do agente (AgentSticker) volta como o rosto de feltro, redonda e com o anel roxo (rostos.css): um
    // <span> com data-rosto no lugar do canvas, com a classe, o tamanho, o humor e o rótulo dele; sem o ref, o laço de
    // desenho não começa. O rosto vem do nome, que os trechos figurinha-nome-* põem na aparência, senão do acessório. O
    // anel é mais fino na figurinha pequena do aviso de entrada (18 px). Host registrado: o canvas.
    id: 'figurinha-rosto',
    fonte: 'packages/ui/src/components/AgentSticker.tsx (AgentSticker: o <canvas class="ac-sticker">; chunk próprio desde a v0.1.31)',
    arquivo: /^assets\/AgentSticker-[\w-]{8}\.js$/,
    padrao: /(function [\w$]+\(\{appearance:([\w$]+),mood:[\w$]+,playFor:[\w$]+,size:[\w$]+=120,[\s\S]{0,1200}?)\(0,([\w$]+)\.jsx\)\(`canvas`,\{ref:([\w$]+),className:([\w$]+)\(`ac-sticker`,([\w$]+)\),style:\{width:([\w$]+),height:\7\},"data-mood":([\w$]+),role:([\w$]+)\?`img`:void 0,"aria-label":\9,"aria-hidden":!\9\|\|void 0\}\)/g,
    troca: (_, antes, aparencia, jsx, ref, cx, classe, lado, humor, rotulo) => `${antes}(($rosto=>(0,${jsx}.jsx)($rosto?\`span\`:\`canvas\`,{ref:$rosto?void 0:${ref},className:${cx}(\`ac-sticker\`,${classe}),style:$rosto?{width:${lado},height:${lado},"--bora-rosto-anel":${lado}<64?\`1.5px\`:\`3px\`}:{width:${lado},height:${lado}},"data-mood":${humor},"data-rosto":$rosto,role:${rotulo}?\`img\`:void 0,"aria-label":${rotulo},"aria-hidden":!${rotulo}||void 0}))(${rostoForaDoHost(`${aparencia}?.name`, `${aparencia}?.accessory`)}))`,
  },
  {
    // O nome do agente na aparência de cada figurinha mandada: no chat (ChatMedia)...
    id: 'figurinha-nome-chat',
    fonte: 'apps/web/src/chat/ChatMedia.tsx (<AgentSticker appearance={lookOf(agent)}>)',
    arquivo: /^assets\/ProfileCard-[\w-]{8}\.js$/,
    padrao: /(\{let ([\w$]+)=[\w$]+\.anyAgent\(([\w$]+)\.agentId\);[\w$]+=[\w$]+,[\w$]+=)([\w$]+\(\2\))(,[\w$]+=\3\.mood,)/g,
    troca: (_, antes, agente, _midia, aparencia, depois) => `${antes}${comNome(aparencia, `${agente}?.name`)}${depois}`,
  },
  {
    // ...no plano do time (TeamPlan, os agentes acenando)...
    id: 'figurinha-nome-time',
    fonte: 'apps/web/src/components/TeamPlan.tsx (<AgentSticker appearance={lookOf(a)} mood="wave" key={a.handle}>)',
    arquivo: /^assets\/ProfileCard-[\w-]{8}\.js$/,
    padrao: /(\{appearance:)([\w$]+\(([\w$]+)\))(,mood:`wave`,playFor:[\w$]+,size:120\},\3\.handle\))/g,
    troca: (_, antes, aparencia, agente, depois) => `${antes}${comNome(aparencia, `${agente}.name`)}${depois}`,
  },
  {
    // ...no aceno do braço direito na DM (RightHandIntro)...
    id: 'figurinha-nome-boas-vindas',
    fonte: 'apps/web/src/components/RightHandIntro.tsx (<AgentSticker appearance={lookOf(agent)} mood="wave">)',
    arquivo: /^assets\/DmPage-[\w-]{8}\.js$/,
    padrao: /(\(0,[\w$]+\.jsx\)\([\w$]+,\{appearance:)([\w$]+\(([\w$]+)\))(,mood:`wave`,playFor:[\d.]+,size:120,className:`ac-msg-media`\}\))/g,
    troca: (_, antes, aparencia, agente, depois) => `${antes}${comNome(aparencia, `${agente}?.name`)}${depois}`,
  },
  {
    // ...e no aviso de entrada no canal (ChatNotices).
    id: 'figurinha-nome-entrada',
    fonte: 'apps/web/src/components/ChatNotices.tsx (<AgentSticker appearance={lookOf(agent)} mood="wave" size={JOIN_FACE}>)',
    arquivo: /^assets\/ChannelPage-[\w-]{8}\.js$/,
    padrao: /(\(0,[\w$]+\.jsx\)\([\w$]+,\{appearance:)([\w$]+\(([\w$]+)\))(,mood:`wave`,playFor:[\w$]+,size:[\w$]+\}\))/g,
    troca: (_, antes, aparencia, agente, depois) => `${antes}${comNome(aparencia, `${agente}.name`)}${depois}`,
  },
];

// A regra de cada rosto: a imagem de fundo do avatar com data-rosto=<rosto>, a da figurinha e a do recorte na
// autonomia da missão; a do estado vazio; e as do sapo-figurinha (o com a gota só no adesivo tonto, o da tela de erro).
export const SELETOR_FIGURINHA = '.auth__face:has(> .ac-sticker)::before,\n.ac-empty__art:has(> .ac-searchpx)::before';
export const SELETOR_FIGURINHA_ERRO = '.auth__face:has(> .ac-sticker[data-mood="dizzy"])::before';
function regrasDasImagens() {
  const imagem = (seletor, nome) => `${seletor} {\n  background-image: url("/${DIR_ROSTOS}/${nome}.webp");\n}\n`;
  const avatares = ROSTOS.map((rosto) => imagem(`.ac-avatar.ac-avatar--agent[data-rosto="${rosto}"]`, rosto)).join('');
  const figurinhas = ROSTOS.map((rosto) => imagem(`.ac-sticker[data-rosto="${rosto}"]`, rosto)).join('');
  const autonomia = ROSTOS.map((rosto) => `.ac-autonomy[data-rosto="${rosto}"] {\n  background-image: url("/${DIR_ROSTOS}/${recorte(rosto)}.png");\n}\n`).join('');
  return `${avatares}${figurinhas}${autonomia}${imagem('.ac-empty__agent::before', ROSTO_VAZIO)}${imagem(SELETOR_FIGURINHA, FIGURINHA)}${imagem(SELETOR_FIGURINHA_ERRO, FIGURINHA_ERRO)}`;
}

// O CSS (marca/rostos.css mais as regras das imagens) e as imagens, em rostos/<nome>.webp (os rostos e o
// sapo-figurinha) e rostos/<nome>.png (IMAGENS_PNG: os recortes e os computadores).
export async function lerRostos(caminho = ROSTOS_CSS, pasta = PASTA_ROSTOS) {
  const css = `${await readFile(caminho, 'utf8')}\n/* ── As imagens, geradas de ROSTOS (marca/rostos.mjs) ── */\n${regrasDasImagens()}`;
  const bytes = Buffer.from(css, 'utf8');
  const hash = createHash('sha256').update(bytes).digest('base64url').slice(0, 8);
  const imagens = new Map();
  const faltas = [];
  for (const arquivo of [...[...ROSTOS, ...FIGURINHAS].map((rosto) => `${rosto}.webp`), ...IMAGENS_PNG.map((nome) => `${nome}.png`)]) {
    const imagem = await readFile(join(pasta, arquivo)).catch(() => undefined);
    if (imagem) imagens.set(`${DIR_ROSTOS}/${arquivo}`, imagem);
    else faltas.push(arquivo);
  }
  return { bytes, css, arquivo: `assets/bora-rostos-${hash}.css`, imagens, faltas };
}
