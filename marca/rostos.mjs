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

// Trecho do chunk do Avatar (packages/ui/src/components/Avatar.tsx), exatamente 1 vez nos .js (como trechosFront).
// Grupos: o acessório já filtrado (data-accessory), se é agente, a aparência, o jsx e o nome. O valor entra no props do
// <span> memoizado; o memo refaz quando muda o filho (o AgentBody, que depende do nome e da aparência), então o
// data-rosto acompanha nome e acessório.
export const TRECHOS_ROSTOS = [
  {
    id: 'rosto-do-agente',
    fonte: 'packages/ui/src/components/Avatar.tsx (Avatar: o <span> com data-kind, data-state, data-accessory)',
    padrao: /(([\w$]+)=([\w$]+)&&([\w$]+)\?\.accessory&&\4\.accessory!==`none`\?\4\.accessory:void 0,[\s\S]{0,600}?\(0,([\w$]+)\.jsx\)\([\w$]+,\{appearance:\4,state:[\w$]+,expression:[\w$]+,name:([\w$]+),[\s\S]{0,1500}?\(0,\5\.jsxs\)\(`span`,\{className:[\w$]+,\.\.\.[\w$]+,"data-kind":[\w$]+,"data-state":[\w$]+,"data-accessory":\2,)(?="data-eyes":)/g,
    troca: (_, antes, _acessorio, agente, aparencia, _jsx, nome) => `${antes}"data-rosto":${agente}&&!document.documentElement.hasAttribute(\`data-host\`)?${funcaoRosto()}(${nome},${aparencia}?.accessory):void 0,`,
  },
  {
    id: 'retrato-da-pessoa',
    fonte: 'packages/ui/src/components/Avatar.tsx (Avatar: PersonPortrait, a foto ou as iniciais)',
    padrao: /([\w$]+)\?\(0,([\w$]+)\.jsx\)\(([\w$]+),\{recipe:\1\}\):([\w$]+)\?\(0,\2\.jsx\)\(`img`,\{src:\4,alt:``\}\):\(0,\2\.jsx\)\(`span`,\{className:`ac-avatar__initials`,children:(([\w$]+)\?[\w$]+\(([\w$]+)\):\7)\}\)/g,
    troca: (_, retrato, jsx, portrait, foto, iniciais) => `${retrato}&&document.documentElement.hasAttribute(\`data-host\`)?(0,${jsx}.jsx)(${portrait},{recipe:${retrato}}):${foto}&&!${retrato}?(0,${jsx}.jsx)(\`img\`,{src:${foto},alt:\`\`}):(0,${jsx}.jsx)(\`span\`,{className:\`ac-avatar__initials\`,children:${iniciais}})`,
  },
];

// A regra de cada rosto: a imagem de fundo do avatar com data-rosto=<rosto>; a do estado vazio; e as do sapo-figurinha
// (o com a gota só no adesivo tonto, o da tela de erro).
export const SELETOR_FIGURINHA = '.auth__face:has(> .ac-sticker)::before,\n.ac-empty__art:has(> .ac-searchpx)::before';
export const SELETOR_FIGURINHA_ERRO = '.auth__face:has(> .ac-sticker[data-mood="dizzy"])::before';
function regrasDasImagens() {
  const imagem = (seletor, nome) => `${seletor} {\n  background-image: url("/${DIR_ROSTOS}/${nome}.webp");\n}\n`;
  const avatares = ROSTOS.map((rosto) => imagem(`.ac-avatar.ac-avatar--agent[data-rosto="${rosto}"]`, rosto)).join('');
  return `${avatares}${imagem('.ac-empty__agent::before', ROSTO_VAZIO)}${imagem(SELETOR_FIGURINHA, FIGURINHA)}${imagem(SELETOR_FIGURINHA_ERRO, FIGURINHA_ERRO)}`;
}

// O CSS (marca/rostos.css mais as regras das imagens) e as imagens, cada uma em rostos/<nome>.webp: os rostos e o
// sapo-figurinha.
export async function lerRostos(caminho = ROSTOS_CSS, pasta = PASTA_ROSTOS) {
  const css = `${await readFile(caminho, 'utf8')}\n/* ── As imagens, geradas de ROSTOS (marca/rostos.mjs) ── */\n${regrasDasImagens()}`;
  const bytes = Buffer.from(css, 'utf8');
  const hash = createHash('sha256').update(bytes).digest('base64url').slice(0, 8);
  const imagens = new Map();
  const faltas = [];
  for (const rosto of [...ROSTOS, ...FIGURINHAS]) {
    const imagem = await readFile(join(pasta, `${rosto}.webp`)).catch(() => undefined);
    if (imagem) imagens.set(`${DIR_ROSTOS}/${rosto}.webp`, imagem);
    else faltas.push(`${rosto}.webp`);
  }
  return { bytes, css, arquivo: `assets/bora-rostos-${hash}.css`, imagens, faltas };
}
