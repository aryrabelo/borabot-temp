// Varredura de referências ao agentes.chat no que o deploy serve, envia ou monta (o <destino> da marca: web/,
// email/, server/). Nada fica fora: cada arquivo é lido como bytes (latin1, então texto e binário dão o mesmo
// offset em bytes), os .br e .gz são descomprimidos e comparados com o arquivo base, e todo .map reprova.
//
//   bun marca/varredura.mjs --pasta /out --permitidos marca/permitidos.tsv [--imagem <digest>] [--commit <sha>]
//
// Também roda em Node 22, sem dependências npm.
//
// Padrões (PADROES, plano §1.2): agentes\.chat, agentes-chat, chat\.agentes\., o TestFlight deles, AGENTESCHAT e o
// nome do app sem ".chat" ("app agentes", "o app agentes", agentes_<versão>_universal). "agentes" sozinho é a palavra
// comum em português e não conta. Os nomes casam sem diferenciar maiúsculas ("Agentes.chat", "AGENTES-CHAT"); o
// código do TestFlight e AGENTESCHAT (a razão social) são exatos, para que `agenteschat://`, `@agenteschat/` e a
// chave `agenteschatName` não sejam achados.
//
// Allowlist (marca/permitidos.tsv): uma linha por exceção, 4 campos separados por tab: glob do arquivo (relativo à
// --pasta; `*` não cruza `/`, `**` cruza; serve só para o hash do nome), trecho literal exato, contagem e motivo.
// Linhas vazias e as que começam com `#` são ignoradas. Um achado é coberto quando cai dentro de uma ocorrência do
// trecho num arquivo que o glob casa. Reprova: achado sem linha que o cubra, trecho com contagem diferente da
// declarada, glob que casa mais (ou menos) de um arquivo, e linha mal formada ou sem motivo.
//
// Pré-comprimidos: um .br/.gz igual ao arquivo base não é varrido de novo (tem os mesmos bytes); um que diverge
// reprova (pré-comprimido velho) e é varrido; um sem arquivo base é varrido.
//
// Saída: uma linha por achado, `arquivo:offset:contexto`, e código 1 se houver algum. Na aprovação grava o selo
// <pasta>/.varredura com o commit do fork (se houver git), o digest da imagem (--imagem) e o sha256 da lista ordenada
// `caminho sha256` de todos os arquivos da --pasta, sem o próprio selo.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

// Os que casam sem diferenciar maiúsculas.
export const PADROES = [
  'agentes\\.chat',
  'agentes-chat',
  'chat\\.agentes\\.',
  // O mais longo antes: "o app agentes" é um achado só, não dois.
  '\\bo app agentes\\b',
  '\\bapp agentes\\b',
  'agentes_[0-9.]+_universal',
];
export const PADROES_EXATOS = ['testflight\\.apple\\.com/join/f5QtGMkg', 'AGENTESCHAT'];
const PROIBIDOS = [new RegExp(PADROES.join('|'), 'gi'), new RegExp(PADROES_EXATOS.join('|'), 'g')];
export const SELO = '.varredura';
const DESCOMPRIMIR = { '.br': brotliDecompressSync, '.gz': gunzipSync };
const CONTEXTO = 32;

function paraPosix(caminho) {
  return caminho.split(sep).join('/');
}

async function listar(raiz, sub = '') {
  const itens = await readdir(join(raiz, sub), { withFileTypes: true });
  const arquivos = [];
  for (const item of itens) {
    const caminho = sub ? join(sub, item.name) : item.name;
    const tipo = item.isSymbolicLink() ? await stat(join(raiz, caminho)) : item;
    if (tipo.isDirectory()) arquivos.push(...await listar(raiz, caminho));
    else if (tipo.isFile()) arquivos.push(paraPosix(caminho));
  }
  return arquivos;
}

export function globParaRegex(glob) {
  let fonte = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      fonte += '.*';
      i++;
    } else if (c === '*') fonte += '[^/]*';
    else if (c === '?') fonte += '[^/]';
    else fonte += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${fonte}$`);
}

// Devolve {regras, falhas}; cada regra guarda a linha do TSV para as mensagens.
export function lerPermitidos(texto, origem = 'permitidos.tsv') {
  const regras = [];
  const falhas = [];
  texto.split('\n').forEach((bruta, indice) => {
    const linha = bruta.replace(/\r$/, '');
    if (!linha.trim() || linha.startsWith('#')) return;
    const onde = `${origem}:${indice + 1}`;
    const campos = linha.split('\t');
    if (campos.length !== 4) return falhas.push(`${onde}: ${campos.length} campos, esperado 4 (glob, trecho, contagem, motivo)`);
    const [glob, trecho, contagem, motivo] = campos;
    if (!glob) return falhas.push(`${onde}: glob vazio`);
    if (!trecho) return falhas.push(`${onde}: trecho vazio`);
    if (!/^[1-9]\d*$/.test(contagem)) return falhas.push(`${onde}: contagem ${JSON.stringify(contagem)} não é inteiro positivo`);
    if (!motivo.trim()) return falhas.push(`${onde}: linha sem motivo`);
    regras.push({ onde, glob, regex: globParaRegex(glob), trecho, latin1: Buffer.from(trecho, 'utf8').toString('latin1'), contagem: Number(contagem), motivo });
  });
  return { regras, falhas };
}

function ocorrencias(texto, trecho) {
  const achadas = [];
  for (let i = texto.indexOf(trecho); i !== -1; i = texto.indexOf(trecho, i + trecho.length)) achadas.push(i);
  return achadas;
}

// O trecho em volta do achado, numa linha: texto em UTF-8 (sem o caractere cortado na borda da janela), binário em
// latin1; o que não é imprimível vira `.`.
function contexto(bytes, inicio, fim) {
  const janela = bytes.subarray(Math.max(0, inicio - CONTEXTO), Math.min(bytes.length, fim + CONTEXTO));
  const texto = janela.toString('utf8').replace(/^\ufffd+|\ufffd+$/g, '');
  return (texto.includes('\ufffd') ? janela.toString('latin1') : texto).replace(/[\x00-\x1f\x7f-\x9f]/g, '.');
}

function achadosEm(bytes) {
  const texto = bytes.toString('latin1');
  const achados = PROIBIDOS.flatMap((regex) => [...texto.matchAll(regex)].map((m) => ({ inicio: m.index, fim: m.index + m[0].length, padrao: m[0] })));
  return { texto, achados: achados.sort((a, b) => a.inicio - b.inicio) };
}

const ehMapa = (arquivo) => /\.map(?:\.br|\.gz)?$/.test(arquivo);

export async function varrer({ pasta, permitidos }) {
  const raiz = resolve(pasta);
  const { regras, falhas: falhasTsv } = typeof permitidos === 'string' ? lerPermitidos(permitidos) : permitidos;
  const relatorio = { pasta: raiz, achados: [], cobertos: 0, arquivos: 0, mapas: 0, arvore: null };
  const achar = (arquivo, offset, mensagem) => relatorio.achados.push({ arquivo, offset, mensagem });
  for (const falha of falhasTsv) achar(falha.slice(0, falha.indexOf(':')), Number(/:(\d+):/.exec(falha)[1]), falha.slice(falha.indexOf(': ') + 2));

  const arquivos = (await listar(raiz)).filter((arquivo) => arquivo !== SELO).sort();
  const existentes = new Set(arquivos);
  relatorio.arquivos = arquivos.length;
  const porArquivo = new Map(arquivos.map((arquivo) => [arquivo, regras.filter((regra) => regra.regex.test(arquivo))]));
  const linhasDoArquivo = new Map();
  const arvore = createHash('sha256');

  for (const arquivo of arquivos) {
    const bytes = await readFile(join(raiz, arquivo));
    arvore.update(`${arquivo} ${createHash('sha256').update(bytes).digest('hex')}\n`);
    let conteudo = bytes;
    const extensao = arquivo.slice(arquivo.lastIndexOf('.'));
    if (DESCOMPRIMIR[extensao]) {
      try {
        conteudo = DESCOMPRIMIR[extensao](bytes);
      } catch (erro) {
        achar(arquivo, 0, `não descomprime (${erro.code ?? erro.message})`);
        continue;
      }
      const base = arquivo.slice(0, -extensao.length);
      if (existentes.has(base)) {
        if (conteudo.equals(await readFile(join(raiz, base)))) continue;
        achar(arquivo, 0, `diverge de ${base} (pré-comprimido velho)`);
      }
    }
    const { texto, achados } = achadosEm(conteudo);
    if (ehMapa(arquivo)) {
      relatorio.mapas++;
      achar(arquivo, 0, `arquivo .map servido (${achados.length} ocorrências dentro)`);
      continue;
    }
    const cobertura = [];
    for (const regra of porArquivo.get(arquivo)) {
      const achadas = ocorrencias(texto, regra.latin1);
      linhasDoArquivo.set(regra, [...(linhasDoArquivo.get(regra) ?? []), { arquivo, achadas: achadas.length }]);
      for (const inicio of achadas) cobertura.push([inicio, inicio + regra.latin1.length]);
    }
    for (const achado of achados) {
      if (cobertura.some(([inicio, fim]) => achado.inicio >= inicio && achado.fim <= fim)) relatorio.cobertos++;
      else achar(arquivo, achado.inicio, contexto(conteudo, achado.inicio, achado.fim));
    }
  }

  for (const regra of regras) {
    const casados = linhasDoArquivo.get(regra) ?? [];
    const [onde, linha] = regra.onde.split(':');
    if (casados.length !== 1) {
      achar(onde, Number(linha), `glob ${regra.glob} casa ${casados.length} arquivos${casados.length ? ` (${casados.map((c) => c.arquivo).join(', ')})` : ''}, esperado 1`);
    } else if (casados[0].achadas !== regra.contagem) {
      achar(onde, Number(linha), `${casados[0].arquivo}: trecho ${JSON.stringify(regra.trecho)} achado ${casados[0].achadas} vezes, declarado ${regra.contagem}`);
    }
  }
  relatorio.arvore = arvore.digest('hex');
  relatorio.ok = relatorio.achados.length === 0;
  return relatorio;
}

export function commitDoFork(pasta = dirname(fileURLToPath(import.meta.url))) {
  const git = (...args) => spawnSync('git', ['-C', pasta, ...args], { encoding: 'utf8' });
  const head = git('rev-parse', 'HEAD');
  if (head.status !== 0) return undefined;
  const sujo = git('status', '--porcelain').stdout.trim() ? '+alterações locais' : '';
  return head.stdout.trim() + sujo;
}

export function textoSelo({ commit, imagem, arvore }) {
  return `commit ${commit ?? 'indisponível'}\nimagem ${imagem ?? 'indisponível'}\narvore ${arvore}\n`;
}

export async function gravarSelo(relatorio, { commit, imagem }) {
  const caminho = join(relatorio.pasta, SELO);
  await writeFile(caminho, textoSelo({ commit, imagem, arvore: relatorio.arvore }));
  return caminho;
}

export function formatarAchados(relatorio) {
  return relatorio.achados.map((achado) => `${achado.arquivo}:${achado.offset}:${achado.mensagem}`).join('\n');
}

function uso(mensagem) {
  return `${mensagem ? `${mensagem}\n` : ''}uso: bun marca/varredura.mjs --pasta /out --permitidos marca/permitidos.tsv [--imagem <digest>] [--commit <sha>]`;
}

export function lerArgumentos(argv) {
  const opcoes = {};
  const valores = { '--pasta': 'pasta', '--permitidos': 'permitidos', '--imagem': 'imagem', '--commit': 'commit' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!valores[arg]) throw new Error(uso(`argumento desconhecido ${arg}`));
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(uso(`${arg} sem valor`));
    opcoes[valores[arg]] = argv[++i];
  }
  for (const obrigatorio of ['pasta', 'permitidos']) if (!opcoes[obrigatorio]) throw new Error(uso(`falta --${obrigatorio}`));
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
  try {
    const permitidos = lerPermitidos(await readFile(opcoes.permitidos, 'utf8'), opcoes.permitidos);
    const relatorio = await varrer({ pasta: opcoes.pasta, permitidos });
    const resumo = `${relatorio.arquivos} arquivos, ${relatorio.cobertos} ocorrências cobertas por ${permitidos.regras.length} linhas de ${opcoes.permitidos}`;
    if (!relatorio.ok) {
      console.log(formatarAchados(relatorio));
      console.error(`varredura: FALHOU, ${relatorio.achados.length} achados; ${resumo}`);
      return 1;
    }
    const selo = await gravarSelo(relatorio, { commit: opcoes.commit ?? commitDoFork(), imagem: opcoes.imagem });
    console.log(`varredura: OK, ${resumo}; selo em ${selo}`);
    return 0;
  } catch (erro) {
    console.error(`varredura: FALHA ${erro.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await principal(process.argv.slice(2));
}
