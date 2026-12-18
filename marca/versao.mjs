// A versão do agentes.chat neste fork: o pin do UPSTREAM contra os lugares que repetem a versão e, com rede, contra o
// upstream e a produção.
//
//   node marca/versao.mjs [--local] [--json]
//
// Também roda em Bun, sem dependências npm. Reprova (código 1, uma linha por divergência) se:
// - o UPSTREAM não tiver TAG vX.Y.Z, COMMIT de 40 hex e IMAGE ghcr.io/agentes-chat/agentes:X.Y.Z@sha256:… da mesma TAG;
// - o README (Base, IMG=, NOVA=, VER=), o BORA_CHANGES (Base atual) ou o comentário da linha 1 do deploy/chatbora.yaml
//   citarem outra versão, commit ou imagem;
// - desktop/aplicar.sh, mobile/aplicar.sh ou mobile/aplicar.test.sh fixarem a tag padrão em vez de ler o UPSTREAM;
// - sem --local: a última tag vX.Y.Z do upstream (tags, nunca a release "Latest", que é a do app de computador deles)
//   não for a do pin, o digest dela no GHCR não for o do pin, ou o /api/health de produção der outra versão.
// Erro de rede sai com código 3, sem decidir nada: a rotina diária não abre issue por isso.
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
export const REPO_UPSTREAM = 'agentes-chat/agentes-chat';
export const IMAGEM_UPSTREAM = 'agentes-chat/agentes';
export const SAUDE = 'https://app.bora.bot/api/health';
// Os scripts que tomam o TAG do UPSTREAM como padrão, e a linha que faz isso.
export const SCRIPTS = ['desktop/aplicar.sh', 'mobile/aplicar.sh', 'mobile/aplicar.test.sh'];
const LE_PIN = /^TAG=(?:\$\{1:-)?\$\(sed -n 's\/\^TAG=\/\/p' "\$[A-Z]+_DIR\/\.\.\/UPSTREAM"\)\}?$/m;
const SEMVER = /^v(\d+)\.(\d+)\.(\d+)$/;
const IMAGEM = new RegExp(`^ghcr\\.io/${IMAGEM_UPSTREAM}:(\\d+\\.\\d+\\.\\d+)@(sha256:[0-9a-f]{64})$`);
const ACEITA = [
  'application/vnd.oci.image.index.v1+json',
  'application/vnd.docker.distribution.manifest.list.v2+json',
  'application/vnd.oci.image.manifest.v1+json',
  'application/vnd.docker.distribution.manifest.v2+json',
].join(', ');

export class ErroRede extends Error {}

// O UPSTREAM (`CHAVE=valor`, `#` comenta) como { tag, commit, imagem, versao, digest, falhas }.
export function lerPin(texto) {
  const valores = {};
  for (const linha of texto.split('\n')) {
    const par = /^([A-Z]+)=(.*)$/.exec(linha);
    if (par) valores[par[1]] = par[2];
  }
  const falhas = [];
  const { TAG: tag, COMMIT: commit, IMAGE: imagem } = valores;
  if (!SEMVER.test(tag ?? '')) falhas.push(`UPSTREAM: TAG=${tag ?? ''}, esperado vX.Y.Z`);
  if (!/^[0-9a-f]{40}$/.test(commit ?? '')) falhas.push(`UPSTREAM: COMMIT=${commit ?? ''}, esperado 40 hex`);
  const img = IMAGEM.exec(imagem ?? '');
  if (!img) falhas.push(`UPSTREAM: IMAGE=${imagem ?? ''}, esperado ghcr.io/${IMAGEM_UPSTREAM}:X.Y.Z@sha256:…`);
  else if (tag !== `v${img[1]}`) falhas.push(`UPSTREAM: IMAGE é ${img[1]} e TAG é ${tag}`);
  return { tag, commit, imagem, versao: tag?.slice(1), digest: img?.[2], falhas };
}

// Os trechos do README que repetem o pin.
export function lerReadme(texto) {
  const base = /^- Versão do upstream: tag `([^`]+)`, commit `([^`]+)`/m.exec(texto);
  const imagem = /^- Imagem pinada: `([^`]+)`/m.exec(texto);
  const uma = (re) => [...texto.matchAll(re)].map((m) => m[1]);
  return { tag: base?.[1], commit: base?.[2], imagem: imagem?.[1], img: uma(/^IMG='([^']*)'/gm), nova: uma(/^NOVA='([^']*)'/gm), ver: uma(/^VER=(\S*)/gm) };
}

// A tag padrão de um script: 'UPSTREAM' quando ele lê o pin, a tag fixa, ou null sem linha TAG= no começo.
export function lerTagPadrao(texto) {
  if (LE_PIN.test(texto)) return 'UPSTREAM';
  const fixa = /^TAG=(?:\$\{1:-)?([^}\s]+)\}?$/m.exec(texto);
  return fixa ? fixa[1] : null;
}

// A versão citada no comentário da linha 1 do chatbora.yaml (`agentes.chat vX.Y.Z`), ou null se não citar.
export function lerYaml(texto) {
  return /^#.*\bagentes\.chat (v\d+\.\d+\.\d+)/.exec(texto.split('\n')[0])?.[1] ?? null;
}

export function lerBoraChanges(texto) {
  const m = /Base atual: upstream `([^`]+)`\s*\(`([^`]+)`\)/.exec(texto);
  return { tag: m?.[1], commit: m?.[2] };
}

// A maior tag vX.Y.Z da lista, em ordem semver; `desktop-v*` e o resto ficam fora.
export function ultimaTag(nomes) {
  let melhor = null;
  for (const nome of nomes) {
    const m = SEMVER.exec(nome);
    if (!m) continue;
    const partes = m.slice(1).map(Number);
    const i = melhor ? partes.findIndex((p, j) => p !== melhor.partes[j]) : 0;
    if (!melhor || (i !== -1 && partes[i] > melhor.partes[i])) melhor = { nome, partes };
  }
  return melhor?.nome ?? null;
}

// As divergências dos arquivos locais contra o pin. `arquivos`: { UPSTREAM, readme, boraChanges, yaml, scripts: {caminho: texto} }.
export function conferirLocal(arquivos) {
  const pin = lerPin(arquivos.UPSTREAM);
  const falhas = [...pin.falhas];
  if (falhas.length) return { pin, falhas };
  const igual = (onde, valor, esperado) => { if (valor !== esperado) falhas.push(`${onde}: ${valor ?? '(não achado)'}, o pin é ${esperado}`); };
  const readme = lerReadme(arquivos.readme);
  igual('README Base (tag)', readme.tag, pin.tag);
  igual('README Base (commit)', readme.commit, pin.commit);
  igual('README Imagem pinada', readme.imagem, pin.imagem);
  for (const [nome, lista, esperado] of [['IMG=', readme.img, pin.imagem], ['NOVA=', readme.nova, pin.imagem], ['VER=', readme.ver, pin.versao]]) {
    if (lista.length === 0) falhas.push(`README ${nome}: não achado`);
    lista.forEach((valor) => igual(`README ${nome}`, valor, esperado));
  }
  const changes = lerBoraChanges(arquivos.boraChanges);
  igual('BORA_CHANGES Base atual (tag)', changes.tag, pin.tag);
  igual('BORA_CHANGES Base atual (commit)', changes.commit, pin.commit);
  const yaml = lerYaml(arquivos.yaml);
  if (yaml !== null) igual('deploy/chatbora.yaml linha 1', yaml, pin.tag);
  for (const [caminho, texto] of Object.entries(arquivos.scripts)) {
    const tag = lerTagPadrao(texto);
    if (tag === null) falhas.push(`${caminho}: sem linha TAG= padrão`);
    else if (tag !== 'UPSTREAM') falhas.push(`${caminho}: TAG padrão fixa em ${tag} (pin ${pin.tag}); leia do UPSTREAM`);
  }
  return { pin, falhas };
}

// As divergências do pin contra o que o upstream e a produção dizem.
export function conferirRede(pin, { ultima, digest, producao }) {
  const falhas = [];
  if (ultima !== pin.tag) falhas.push(`upstream: última tag ${ultima}, o pin é ${pin.tag}`);
  if (digest !== pin.digest) falhas.push(`GHCR: ${ultima} é ${digest}, o pin é ${pin.digest}`);
  if (producao !== pin.versao) falhas.push(`produção: ${SAUDE} diz ${producao}, o pin é ${pin.versao}`);
  return falhas;
}

async function buscar(url, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(20000) });
  } catch (erro) {
    throw new ErroRede(`${url}: ${erro.message}`);
  }
  if (!resposta.ok) throw new ErroRede(`${url}: HTTP ${resposta.status}`);
  return resposta;
}

async function tagsUpstream() {
  const cabecalhos = { Accept: 'application/vnd.github+json', 'User-Agent': 'chat-bora-bot-versao' };
  if (process.env.GITHUB_TOKEN) cabecalhos.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const nomes = [];
  let url = `https://api.github.com/repos/${REPO_UPSTREAM}/tags?per_page=100`;
  while (url) {
    const resposta = await buscar(url, { headers: cabecalhos });
    nomes.push(...(await resposta.json()).map((tag) => tag.name));
    url = /<([^>]+)>;\s*rel="next"/.exec(resposta.headers.get('link') ?? '')?.[1];
  }
  return nomes;
}

async function digestGhcr(versao) {
  const { token } = await (await buscar(`https://ghcr.io/token?scope=repository:${IMAGEM_UPSTREAM}:pull`)).json();
  const resposta = await buscar(`https://ghcr.io/v2/${IMAGEM_UPSTREAM}/manifests/${versao}`, {
    method: 'HEAD',
    headers: { Authorization: `Bearer ${token}`, Accept: ACEITA },
  });
  return resposta.headers.get('docker-content-digest');
}

async function versaoProducao() {
  return (await (await buscar(SAUDE)).json()).version;
}

export async function lerArquivos(raiz = RAIZ) {
  const ler = (caminho) => readFile(join(raiz, caminho), 'utf8');
  const scripts = {};
  for (const caminho of SCRIPTS) scripts[caminho] = await ler(caminho);
  return { UPSTREAM: await ler('UPSTREAM'), readme: await ler('README.md'), boraChanges: await ler('BORA_CHANGES.md'), yaml: await ler('deploy/chatbora.yaml'), scripts };
}

function uso(mensagem) {
  return `${mensagem ? `${mensagem}\n` : ''}uso: node marca/versao.mjs [--local] [--json]`;
}

export function lerArgumentos(argv) {
  const opcoes = { local: false, json: false };
  for (const arg of argv) {
    if (arg === '--local') opcoes.local = true;
    else if (arg === '--json') opcoes.json = true;
    else throw new Error(uso(`argumento desconhecido ${arg}`));
  }
  return opcoes;
}

async function principal(argv) {
  let opcoes;
  try {
    opcoes = lerArgumentos(argv);
  } catch (erro) {
    console.error(erro.message);
    return 2;
  }
  const { pin, falhas } = conferirLocal(await lerArquivos());
  const relatorio = { ok: false, pin: { tag: pin.tag, commit: pin.commit, imagem: pin.imagem }, falhas };
  if (!opcoes.local && pin.falhas.length === 0) {
    try {
      const ultima = ultimaTag(await tagsUpstream());
      const [digest, producao] = await Promise.all([digestGhcr(ultima.slice(1)), versaoProducao()]);
      Object.assign(relatorio, { upstream: ultima, ghcr: digest, producao });
      falhas.push(...conferirRede(pin, { ultima, digest, producao }));
    } catch (erro) {
      if (!(erro instanceof ErroRede)) throw erro;
      console.error(`versão: REDE ${erro.message}`);
      return 3;
    }
  }
  relatorio.ok = falhas.length === 0;
  if (opcoes.json) console.log(JSON.stringify(relatorio));
  else {
    const linhas = [['UPSTREAM (pin)', pin.tag], ['README, BORA_CHANGES, yaml, aplicar.sh', falhas.length && opcoes.local ? 'diverge' : pin.tag]];
    if (!opcoes.local) linhas.push(['upstream (última tag)', relatorio.upstream], ['GHCR digest', relatorio.ghcr], ['produção /api/health', relatorio.producao]);
    console.log(linhas.map(([fonte, valor]) => `${fonte.padEnd(42)} ${valor ?? '-'}`).join('\n'));
    if (falhas.length) console.log(falhas.join('\n'));
  }
  console.error(`versão: ${relatorio.ok ? 'OK' : `FALHOU, ${falhas.length} divergências`}${opcoes.local ? ' (local)' : ''}`);
  return relatorio.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await principal(process.argv.slice(2));
}
