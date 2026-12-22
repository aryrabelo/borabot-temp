// Mods: pedaços de interface que ligam por workspace, sem trocar o bundle; o marca.mjs chama daqui. README, "Marca".
//
// - Cada mod é marca/mods/<nome>/{mod.json,mod.css,mod.js}. No build, vira assets/bora-mod-<nome>-<hash>.{js,css} e
//   entra num manifesto fechado (nome → arquivos e sha256) gerado aqui e embutido no carregador
//   (assets/bora-mods-<hash>.js, clássico, ligado antes do </body> do index.html como o do trilho). Nada do manifesto
//   vem de fora.
// - O carregador (marca/mods.js) lê GET /bora/mods.json?org=<id> (mesma origem, com o cookie): 200
//   { ok: true, mods: [nomes] }; 204, erro ou rede = nenhum. Liga só os nomes que estão no manifesto E na resposta, pelos
//   arquivos do manifesto com integrity (a resposta é só uma lista de nomes, nunca URL). Um mod com `sempre` no mod.json
//   não depende de estar instalado: liga quando GET <sempre>?org= dá 200 (a loja, que é por onde se instala o resto).
//   O org da rota só vale se for UUID. A escolha de cada org fica na memória (uma leitura por workspace aberto); ao
//   trocar, aplica a diferença: o que continua ligado não sai do DOM, só recebe o org novo, e resposta velha é
//   descartada.
// - Um mod se registra com __boraMods.registrar(nome, { ligar(org), desligar() }); ligar pode vir de novo com outro org.
// - Âncoras (pendentesMods): o que o mod.css usa do upstream (classes, atributos data-*, variáveis; os nomes bora-* são
//   nossos) e os `textos` do mod.json no JS do dist; a ausência de um é falha do build.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ancorasTema, riscarAncoras } from './tema.mjs';
import { orgDaRota } from './trilho.mjs';

export const PASTA_MODS = fileURLToPath(new URL('./mods/', import.meta.url));
export const MODS_JS = fileURLToPath(new URL('./mods.js', import.meta.url));
export const MARCA_MODS = 'data-marca="mods"';
export const MODS_JSON = '/bora/mods.json';
const NOME = /^[a-z][a-z0-9-]{0,31}$/;
const SEMPRE = /^\/bora\/[a-z0-9-]+\.json$/;
const CAMPOS = new Set(['textos', 'sempre']);

// O org da rota só se for um UUID (o id de workspace do app): senão, nenhum pedido e nenhum mod.
export function orgUuid(caminho) {
  const org = orgDaRota(caminho);
  return org && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(org) ? org : null;
}

// Os nomes instalados na resposta do /bora/mods.json: só com ok e uma lista; o que não é texto sai.
export function nomesDaResposta(corpo) {
  return corpo?.ok === true && Array.isArray(corpo.mods) ? corpo.mods.filter((nome) => typeof nome === 'string') : [];
}

// Os mods a ligar: percorre o manifesto (nome fora dele nunca liga). Com `sempre`, vale a leitura dele; sem, estar
// instalado.
export function escolherMods(manifesto, instalados, sempreOk) {
  return Object.keys(manifesto).filter((nome) => (manifesto[nome].sempre ? sempreOk[nome] === true : instalados.includes(nome)));
}

export const PUROS = [orgDaRota, orgUuid, nomesDaResposta, escolherMods];

export function montarCarregador(corpo, manifesto) {
  return [
    '/* Bora.Bot: mods por workspace (marca/mods.mjs). */',
    '(function () {',
    "'use strict';",
    `const MANIFESTO = Object.freeze(${JSON.stringify(manifesto)});`,
    `const MODS_JSON = ${JSON.stringify(MODS_JSON)};`,
    ...PUROS.map((funcao) => funcao.toString()),
    corpo.trim(),
    '})();',
    '',
  ].join('\n');
}

const hash = (bytes) => createHash('sha256').update(bytes).digest('base64url').slice(0, 8);
const integridade = (bytes) => `sha256-${createHash('sha256').update(bytes).digest('base64')}`;

// Lê marca/mods/, monta os arquivos com hash, o manifesto e o carregador. `faltas`: o que impede um mod de entrar.
export async function lerMods({ pasta = PASTA_MODS, js = MODS_JS } = {}) {
  const mods = [];
  const faltas = [];
  const entradas = (await readdir(pasta, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  for (const nome of entradas) {
    if (!NOME.test(nome)) {
      faltas.push(`${nome}: nome fora de ${NOME}`);
      continue;
    }
    let config;
    try {
      config = JSON.parse(await readFile(join(pasta, nome, 'mod.json'), 'utf8'));
    } catch (erro) {
      faltas.push(`${nome}/mod.json: ${erro.code === 'ENOENT' ? 'não existe' : erro.message}`);
      continue;
    }
    const estranhos = Object.keys(config).filter((campo) => !CAMPOS.has(campo));
    if (estranhos.length) faltas.push(`${nome}/mod.json: campo desconhecido ${estranhos.join(', ')}`);
    const textos = config.textos ?? [];
    if (!Array.isArray(textos) || textos.some((t) => typeof t !== 'string' || !t)) faltas.push(`${nome}/mod.json: textos tem de ser uma lista de textos`);
    if (config.sempre !== undefined && !SEMPRE.test(config.sempre)) faltas.push(`${nome}/mod.json: sempre fora de ${SEMPRE}`);
    const arquivos = {};
    for (const tipo of ['js', 'css']) {
      try {
        const bytes = await readFile(join(pasta, nome, `mod.${tipo}`));
        arquivos[tipo] = { bytes, arquivo: `assets/bora-mod-${nome}-${hash(bytes)}.${tipo}`, sha256: integridade(bytes) };
      } catch {
        faltas.push(`${nome}/mod.${tipo}: não existe`);
      }
    }
    if (arquivos.js && arquivos.css) mods.push({ nome, textos: Array.isArray(textos) ? textos : [], sempre: config.sempre, js: arquivos.js, css: arquivos.css });
  }
  const manifesto = Object.fromEntries(
    mods.map((mod) => [mod.nome, { js: `/${mod.js.arquivo}`, css: `/${mod.css.arquivo}`, sha256: { js: mod.js.sha256, css: mod.css.sha256 }, ...(mod.sempre ? { sempre: mod.sempre } : {}) }]),
  );
  const bytes = Buffer.from(montarCarregador(await readFile(js, 'utf8'), manifesto), 'utf8');
  return { mods, manifesto, faltas, carregador: { bytes, arquivo: `assets/bora-mods-${hash(bytes)}.js` } };
}

// O que falta achar no dist, por mod: as âncoras do mod.css (menos bora-*) e os textos do mod.json nos .js.
export function pendentesMods(mods) {
  return new Map(
    mods.map((mod) => {
      const { classes, atributos, variaveis } = ancorasTema(mod.css.bytes.toString('utf8'));
      return [mod.nome, {
        classes: new Set(classes.filter((c) => !c.startsWith('bora-'))),
        atributos: new Set(atributos.filter((a) => !a.startsWith('data-bora-'))),
        variaveis: new Set(variaveis),
        textos: new Set(mod.textos),
      }];
    }),
  );
}

export function riscarMods(pendentes, texto, ehCss) {
  for (const pendente of pendentes.values()) {
    riscarAncoras(pendente, texto, ehCss);
    if (!ehCss) for (const trecho of pendente.textos) if (texto.includes(trecho)) pendente.textos.delete(trecho);
  }
}

export function faltasMods(pendentes) {
  return [...pendentes].flatMap(([nome, p]) => [
    ...[...p.classes].map((c) => `${nome}: classe .${c}`),
    ...[...p.variaveis].map((v) => `${nome}: variável ${v}`),
    ...[...p.atributos].map((a) => `${nome}: atributo ${a}`),
    ...[...p.textos].map((t) => `${nome}: texto ${t} no JS`),
  ]);
}
