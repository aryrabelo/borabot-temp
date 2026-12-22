// Checagem de env do serviço `agentes` em deploy/chatbora.yaml (plano §2.7 e §3b): o servidor não chama
// `*.agentes.chat` nem manda e-mail em nome do agentes.chat.
//
//   node marca/env.mjs [--yaml deploy/chatbora.yaml]
//
// Também roda em Bun, sem dependências npm. Lê só o yaml versionado, nunca o .env: as variáveis daqui são literais no
// yaml, e um `${VAR}` vindo do .env não é aceito no lugar delas.
//
// Reprova (código 1, uma linha por falha) se:
// - faltar uma das variáveis de ESPERADO, ou o valor dela for outro;
// - EMAIL_FROM faltar, citar "agentes" ou não for `Nome <endereço@mail.bora.bot>` (domínio verificado no Cloudflare
//   Email Sending), ou SMTP_URL não for `${SMTP_URL:?}` (o token vem do .env; sem ela o e-mail vai só para o log);
// - algum valor de env casar com os padrões da varredura (marca/varredura.mjs, PADROES e PADROES_EXATOS). "agentes"
//   sozinho é o usuário e o banco do Postgres (DATABASE_URL) e não conta;
// - uma variável aparecer duas vezes, ou o bloco `environment` do serviço não for um mapa `NOME: valor`;
// - OUTBOUND_ALLOW_HOSTS não for exatamente HOSTS_PERMITIDOS, nessa ordem (a lista libera o nome em qualquer porta), ou
//   o `extra_hosts` do serviço não for exatamente EXTRA_HOSTS, uma linha por nome;
// - aparecer uma de REDE_ABERTA: o workspace de um cliente alcançaria a rede do servidor;
// - TRUSTED_PROXIES não for exatamente FAIXAS_CLOUDFLARE: uma faixa a mais deixaria um cliente forjar o IP no
//   X-Forwarded-For (rate limit, Turnstile, sessões).
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PADROES, PADROES_EXATOS } from './varredura.mjs';

// Nome, valor esperado e o que o valor desliga (packages/config/src/schema.ts da v0.1.18; os mesmos da v0.1.14).
export const ESPERADO = [
  ['TELEMETRY', 'off', 'relatório diário de uso para telemetry.agentes.chat (TELEMETRY_URL)'],
  ['PROBLEM_REPORT_URL', 'off', 'o "Enviar relatório" para telemetry.agentes.chat; o botão só copia'],
  ['FEEDBACK_RELAY', 'false', 'o formulário de feedback para app.agentes.chat (FEEDBACK_URL)'],
  ['FEEDBACK_INBOX', 'false', 'a rota /api/feedback/inbox (só existe no Cloud deles)'],
  // direct (2026-12-18): o iPhone recebe direto da Apple com a chave APNs do time; o relay só entra com relay ou auto.
  ['PUSH_SENDER', 'direct', 'o push do app de celular pelo relay app.agentes.chat (PUSH_RELAY_URL)'],
  // Sem ALLOW_SIGNUP=true o default liga o endpoint de modelo na rede do servidor (allowsPrivateEndpoints, v0.1.20).
  ['MODEL_ENDPOINTS_PRIVATE', 'false', 'o endpoint de modelo próprio de um workspace na rede do servidor e por http'],
];
export const DOMINIO_EMAIL = 'mail.bora.bot';
const SMTP_URL = '${SMTP_URL:?}';
// O nó da tailnet que só expõe o gateway da Magpie (decisão do Ary, 2026-12-02), e o extra_hosts que o resolve: o DNS
// do Docker no contêiner não resolve a tailnet.
export const HOST_MAGPIE = 'magpie-bora.<tailnet>.ts.net';
// O servidor MCP da loja do Crie Histórias no m5 (conector "Crie Loja" do workspace BoraLoop, decisão do Ary,
// 2026-12-14). O nome público resolve para o IP tailnet do m5; a política da tailnet só deixa o servidor alcançar o m5
// nas portas 8444 e 18787, e o servidor da loja exige X-Api-Key.
export const HOST_LOJA = 'loja.ts.bora.bot';
// O cérebro dos agentes fechados da loja (decisão do Ary, 2026-12-21): o serviço cerebro-qualifica da stack, só na rede
// interna. O alias tem ponto porque a config recusa um nome sem ponto (HOST_LABELS, schema.ts da v0.1.33).
export const HOST_CEREBRO = 'qualifica.cerebro.internal';
export const HOSTS_PERMITIDOS = [HOST_MAGPIE, HOST_LOJA, HOST_CEREBRO];
const EXTRA_HOSTS = [`${HOST_MAGPIE}:\${MAGPIE_BORA_IP:?}`, `${HOST_LOJA}:100.88.227.102`];
const REDE_ABERTA = ['OUTBOUND_ALLOW_CIDRS', 'HOST_COMPUTER_TOKEN'];
// app.bora.bot atrás do proxy da Cloudflare (2026-12-20): as faixas de https://api.cloudflare.com/client/v4/ips, na
// ordem da API (IPv4 e depois IPv6). As mesmas ficam no Traefik (forwardedHeaders.trustedIPs).
export const FAIXAS_CLOUDFLARE = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18',
  '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
  '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22', '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32',
  '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];
export const YAML_PADRAO = join(dirname(fileURLToPath(import.meta.url)), '..', 'deploy', 'chatbora.yaml');
const SERVICO = 'agentes';
const PROIBIDOS = [new RegExp(PADROES.join('|'), 'i'), new RegExp(PADROES_EXATOS.join('|'))];

function valorYaml(bruto) {
  if (bruto.startsWith('"')) return JSON.parse(bruto);
  if (bruto.startsWith("'")) return bruto.slice(1, -1).replaceAll("''", "'");
  return bruto.replace(/\s+#.*$/, '');
}

// O mapa `environment` de services.<SERVICO> como [nome, valor, linha], só no recuo que o chatbora.yaml usa
// (2 espaços por nível). Qualquer outra forma vira falha: a checagem não adivinha.
export function lerEnv(texto) {
  const linhas = texto.split('\n');
  const env = [];
  const falhas = [];
  let nivel = 0;
  let achou = false;
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    if (!linha.trim() || linha.trim().startsWith('#')) continue;
    const recuo = linha.length - linha.trimStart().length;
    if (nivel === 0 && linha === 'services:') nivel = 1;
    else if (nivel === 1 && recuo === 0) nivel = 0;
    else if (nivel === 1 && linha === `  ${SERVICO}:`) nivel = 2;
    else if (nivel === 2 && recuo <= 2) nivel = 1;
    else if (nivel === 2 && linha === '    environment:') { nivel = 3; achou = true; }
    else if (nivel === 3 && recuo <= 4) break;
    else if (nivel === 3) {
      const par = /^ {6}([A-Z][A-Z0-9_]*): (.+)$/.exec(linha);
      if (!par) { falhas.push(`linha ${i + 1}: esperado "NOME: valor" em environment: ${linha.trim()}`); continue; }
      try {
        env.push([par[1], valorYaml(par[2].trim()), i + 1]);
      } catch {
        falhas.push(`linha ${i + 1}: valor entre aspas inválido em ${par[1]}`);
      }
    }
  }
  if (!achou) falhas.push(`services.${SERVICO}.environment não encontrado`);
  return { env, falhas };
}

// A lista `extra_hosts` de services.<SERVICO> (itens `- valor` no recuo 6), ou null sem o bloco.
export function lerExtraHosts(texto) {
  const linhas = texto.split('\n');
  let nivel = 0;
  let lista = null;
  for (const linha of linhas) {
    if (!linha.trim() || linha.trim().startsWith('#')) continue;
    const recuo = linha.length - linha.trimStart().length;
    if (nivel === 0 && linha === 'services:') nivel = 1;
    else if (nivel === 1 && recuo === 0) nivel = 0;
    else if (nivel === 1 && linha === `  ${SERVICO}:`) nivel = 2;
    else if (nivel === 2 && recuo <= 2) nivel = 1;
    else if (nivel === 2 && linha === '    extra_hosts:') { nivel = 3; lista = []; }
    else if (nivel === 3 && recuo <= 4) break;
    else if (nivel === 3) lista.push(/^ {6}- (.+)$/.test(linha) ? valorYaml(linha.trim().slice(2).trim()) : linha.trim());
  }
  return lista;
}

export function conferirEnv(texto) {
  const { env, falhas } = lerEnv(texto);
  const valores = new Map();
  for (const [nome, valor, linha] of env) {
    if (valores.has(nome)) falhas.push(`linha ${linha}: ${nome} repetida`);
    valores.set(nome, valor);
    if (PROIBIDOS.some((padrao) => padrao.test(valor))) falhas.push(`linha ${linha}: ${nome} cita o agentes.chat: ${valor}`);
  }
  for (const [nome, esperado, desliga] of ESPERADO) {
    const valor = valores.get(nome);
    if (valor === undefined) falhas.push(`falta ${nome}=${esperado} (desliga ${desliga})`);
    else if (valor !== esperado) falhas.push(`${nome}=${valor}, esperado ${esperado} (desliga ${desliga})`);
  }
  const de = valores.get('EMAIL_FROM');
  const formato = new RegExp(`^[^<>@]+ <[^<>@\\s]+@${DOMINIO_EMAIL.replaceAll('.', '\\.')}>$`);
  if (de === undefined) falhas.push(`falta EMAIL_FROM (sem ela o remetente é "agentes.chat <ping@HOST>")`);
  else if (/agentes/i.test(de)) falhas.push(`EMAIL_FROM cita "agentes": ${de}`);
  else if (!formato.test(de)) falhas.push(`EMAIL_FROM fora do formato "Nome <endereço@${DOMINIO_EMAIL}>": ${de}`);
  const smtp = valores.get('SMTP_URL');
  if (smtp !== SMTP_URL) falhas.push(`SMTP_URL=${smtp ?? '(falta)'}, esperado ${SMTP_URL} (o token vem do .env; sem ela o e-mail só vai para o log)`);
  const permitidos = valores.get('OUTBOUND_ALLOW_HOSTS');
  const lista = HOSTS_PERMITIDOS.join(',');
  if (permitidos === undefined) falhas.push(`falta OUTBOUND_ALLOW_HOSTS=${lista} (a Magpie dos workspaces do Ary, a loja do m5 e o cérebro da loja)`);
  else if (permitidos !== lista) falhas.push(`OUTBOUND_ALLOW_HOSTS=${permitidos}, esperado só ${lista} (a lista libera cada nome em qualquer porta)`);
  for (const nome of REDE_ABERTA) if (valores.has(nome)) falhas.push(`${nome} abre a rede do servidor a qualquer workspace; tire do yaml`);
  const proxies = valores.get('TRUSTED_PROXIES');
  const faixas = FAIXAS_CLOUDFLARE.join(',');
  if (proxies !== faixas) falhas.push(`TRUSTED_PROXIES=${proxies ?? '(falta)'}, esperado só as faixas da Cloudflare ${faixas} (outra faixa deixa o cliente forjar o IP)`);
  const extra = lerExtraHosts(texto);
  const esperados = EXTRA_HOSTS.map((linha) => `"${linha}"`).join(', ');
  if (extra === null) falhas.push(`falta extra_hosts com ${esperados} em services.${SERVICO}`);
  else if (extra.join('\n') !== EXTRA_HOSTS.join('\n')) falhas.push(`extra_hosts de services.${SERVICO}: ${extra.join(', ')}, esperado só ${esperados}`);
  return { ok: falhas.length === 0, variaveis: env.length, falhas };
}

function uso(mensagem) {
  return `${mensagem ? `${mensagem}\n` : ''}uso: node marca/env.mjs [--yaml deploy/chatbora.yaml]`;
}

export function lerArgumentos(argv) {
  if (argv.length === 0) return { yaml: YAML_PADRAO };
  if (argv[0] !== '--yaml') throw new Error(uso(`argumento desconhecido ${argv[0]}`));
  if (argv[1] === undefined || argv[1].startsWith('--')) throw new Error(uso('--yaml sem valor'));
  if (argv.length > 2) throw new Error(uso(`argumento desconhecido ${argv[2]}`));
  return { yaml: argv[1] };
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
    const relatorio = conferirEnv(await readFile(opcoes.yaml, 'utf8'));
    if (!relatorio.ok) {
      console.log(relatorio.falhas.join('\n'));
      console.error(`env: FALHOU, ${relatorio.falhas.length} falhas em ${opcoes.yaml}`);
      return 1;
    }
    console.log(`env: OK, ${relatorio.variaveis} variáveis de services.${SERVICO} em ${opcoes.yaml}`);
    return 0;
  } catch (erro) {
    console.error(`env: FALHA ${erro.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await principal(process.argv.slice(2));
}
