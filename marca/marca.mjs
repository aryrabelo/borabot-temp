// Marca do Bora.Bot sobre a imagem oficial do agentes.chat, sem recompilar: grava uma CÓPIA do
// web buildado (/app/apps/web/dist), da pasta de e-mails do engine (/app/packages/engine/src/email) e
// de arquivos avulsos do servidor (SERVIDOR) com o nome, os ícones, o logo, o idioma padrão e, opcional,
// a cor trocados. Roda uma vez, dentro da própria imagem (Bun), antes do app; o app usa
// WEB_DIR=<destino>/web e monta só leitura o que o relatório lista em "montagens". README, seção
// "Marca"; BORA_CHANGES.md explica o que fica de propósito.
//
//   bun marca/marca.mjs --origem /app --destino /out --nome "Bora.Bot" --url https://app.bora.bot [--cor '#rrggbb'] [--sem-tema] [--sem-rostos] [--sem-trilho] [--sem-mods] [--dry-run]
//
// Também roda em Node 22, sem dependências npm.
//
// O que troca:
// - Texto: "agentes.chat" vira --nome nos 14 bundles de idioma do front (assets/<idioma>-<hash>.js),
//   no index.html, unavailable.html, screen.html, sw.js, nas páginas avulsas da v0.1.31 (public-drive.html, o Drive
//   público, e wiki-map.html, o mapa da wiki: só o <title>), no nome do produto que o título da aba usa
//   (PRODUCT_NAME de apps/web/src/i18n/index.ts) e em email/words/*.ts e email/layout.ts.
//   Fica, e conta como "mantida": URL, domínio, endereço e identificador (app.agentes.chat,
//   https://agentes.chat/..., x@agentes.chat, o cidOf, agentes.chat.app); os valores de
//   about.basedOn e about.copyright (atribuição do NOTICE); o agenteschatName (o agentes.chat como app
//   de origem numa importação); e "agentes.chat Cloud", o serviço hospedado do upstream. Os textos
//   legais (chunk LegalPage) e os demais chunks de código não são tocados.
// - Login: a linha "Feito com agentes.chat" (auth.poweredBy) do AuthLayout sai (trecho sem-feito-com); o texto do
//   poweredBy, sem uso, segue a troca do nome como qualquer outro.
// - Mapas de código: os .map do dist (o código-fonte, com todos os literais) não vão para o destino, e cada chunk perde
//   a última linha `//# sourceMappingURL=...` (tirarMapas).
// - index.html: og:image e twitter:image apontam para <url>/og.png; og:image:alt descreve o og.png novo.
// - manifest.webmanifest (PWA, desde a v0.1.16): name e short_name viram --nome; description, theme_color e
//   background_color, os de MANIFESTO; cada ícone que ele lista tem de ter o par em marca/icones/.
// - Idioma: um script no começo do <head> do index.html e do unavailable.html grava o cookie
//   agentes_locale=pt-BR (1 ano) só quando não há esse cookie nem escolha salva no aparelho
//   (localStorage "agentes.locale", "auto" incluído).
// - unavailable.html: o favicon e a marca embutidos (SVG do agente) viram o PNG de 48 px do favicon.ico novo; o
//   horizonte e o spinner em pixels saem, e o sapo grande (apple-touch-icon.png, embutido) fica acima do título.
// - Cor (--cor): --agent, --agent2 e --agent-soft do tema claro e os literais dessas cores nos CSS.
// - Ícones: cada arquivo de marca/icones/ substitui o de mesmo caminho no dist (falta no dist = falha).
// - Trechos do front compilado (trechosFront): o logo "agentes" (Logo e LogoMark de @agenteschat/ui) vira
//   o sapo (/favicon.svg) mais --nome; o agente do produto ao lado da pergunta nas telas de entrada,
//   convite e nova senha vira o sapo (fora de host registrado); e o idioma "automático" (detectedLocale)
//   vira pt-BR. No "Conectar uma IA" (ConnectChoices), o cartão Bora.bot vem primeiro e abre o WhatsApp; Claude,
//   ChatGPT, os outros planos e a chave de API ficam atrás do botão recolhido "Avançado"; o OpenCode grátis sai.
//   O provedor de chave "OpenRouter" se chama Bora.bot. O passo "Conecte uma IA" do cadastro ganha, acima das
//   escolhas, o card Bora.Bot (créditos), que leva ao "Conectar depois" (TEXTOS_BORA_IA). Uso em créditos, como no
//   agentic.bora.bot: o logo do OpenRouter vira o sapo; o preço em US$ dos modelos só aparece a quem tem
//   manage_credentials (o OrgProvider marca o <html> com data-bora-chaves); Configurações › IA e uso ganha o painel
//   "Créditos e limites": saldo, usados e janelas lidos de /bora/creditos.json (o `bora`) e o link para a página de
//   créditos do Bora.Bot (TEXTOS_CREDITOS, preencherCreditos). Num workspace com créditos, ninguém vê US$ em IA e uso
//   nem em nenhuma outra tela (creditosDaOrg, marcarCreditos e o atributo data-bora-creditos, semUsdNaResposta no
//   createRequester; trechos uso-sem-*, governanca-sem-usd, *-sem-orcamento, *-sem-custo, semana-sem-usd e
//   aprovacoes-sem-teto). Cada padrão tem de
//   aparecer exatamente 1 vez nos .js do dist.
// - Textos de idioma (TEXTOS_PACOTE, TEXTOS_CONECTAR e TEXTOS_FUNDO), só pt-BR e en: os textos do hold de cobrança
//   `ended` dizem que o pacote do mês acabou, em vez de que a assinatura terminou; "Outro plano" vira "Avançado";
//   "OpenRouter" vira "Bora.bot" nas chaves, no seletor de modelo e nos erros; a nota do diálogo de fundos fala do
//   primeiro dos Desenhos, não do céu (que o tema esconde). Cada literal tem de aparecer exatamente 1 vez no bundle do
//   idioma.
// - Servidor (SERVIDOR): cópia inteira do arquivo da imagem com uma troca mínima, gravada em
//   <destino>/server/<caminho em /app>. O sha256 do original tem de ser o esperado: se o upstream mudou o
//   arquivo, falha em vez de sobrepor uma versão diferente.
// - Tema (--sem-tema desliga): marca/tema.css como assets/bora-tema-<hash>.css, ligado no fim do <body> do index.html,
//   e DM e canal sem bolhas por padrão (TRECHOS_TEMA). Detalhes em marca/tema.mjs.
// - Rostos (--sem-rostos desliga): o agente com um rosto de marca/rostos/ (por nome ou acessório) e anel roxo, no
//   lugar do boneco em pixels: data-rosto no Avatar (TRECHOS_ROSTOS), as imagens em rostos/<rosto>.webp e
//   assets/bora-rostos-<hash>.css ligado depois do tema. Com eles, o computador liso, o rosto no ícone do app com o
//   agente, na autonomia da missão e na figurinha do agente (as artes em rostos/*.png). Detalhes em marca/rostos.mjs.
// - Trilho (--sem-trilho desliga): a coluna de workspaces à esquerda, como a do Slack, e o logo do workspace aberto na
//   aba e no Dock do app do Mac: assets/bora-trilho-<hash>.js e .css ligados no fim do <body> do index.html, sem trocar
//   o bundle. Detalhes em marca/trilho.mjs.
// - Mods (--sem-mods desliga): os de marca/mods/ (o primeiro é a Loja na barra lateral) em assets/bora-mod-*, com um
//   manifesto fechado no carregador assets/bora-mods-<hash>.js, ligado no fim do <body>; liga por workspace conforme
//   /bora/mods.json. Detalhes em marca/mods.mjs.
// - Computador da nuvem (marcarRunner): no runner/agentes-runner.mjs, o papel de parede e o botão do menu do XFCE em
//   base64 viram os de marca/runner/ (marca/gerar-icones.sh), e os textos que a pessoa vê (RUNNER_TEXTOS) dizem o
//   nome. O que é protocolo ou caminho ("agentes.chat secret v1", .agentes/, serviços do systemd) fica. Cada trecho
//   tem a contagem conferida. O sha256 do runner muda: o --runner-sha256 do agentic-platform muda no mesmo deploy.
// - Pré-comprimidos: o .br e o .gz de cada arquivo alterado (ícones inclusive) são regerados do arquivo novo; o
//   servidor os manda no lugar do arquivo desde a v0.1.13.
// - Cache (renomearAlterados): cada arquivo de assets/ alterado ganha outro hash no nome, e quem o cita pelo nome muda
//   junto, em cadeia, até os HTML. O app serve /assets/* como immutable por um ano.
//
// Estrito: qualquer checagem que falha sai com código 1 sem gravar nada. Idempotente: parte sempre da
// origem, que nunca é alterada; grava em pastas temporárias dentro do destino e troca no fim.
import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brotliCompressSync, constants as zlib, gzipSync } from 'node:zlib';
import { lerRostos, MARCA_ROSTOS, TRECHOS_ROSTOS } from './rostos.mjs';
import { faltasTema, lerTema, ligarFolha, ligarTema, pendentesTema, riscarAncoras, TRECHOS_TEMA } from './tema.mjs';
import { faltasMods, lerMods, MARCA_MODS, pendentesMods, riscarMods } from './mods.mjs';
import { faltasTrilho, lerTrilho, ligarScript, MARCA_TRILHO, pendentesTrilho, riscarTrilho } from './trilho.mjs';

export const IDIOMAS = ['en', 'pt-BR', 'es', 'fr', 'de', 'it', 'nl', 'ja', 'ko', 'zh-Hans', 'id', 'tr', 'pl', 'ru'];
export const NOME_UPSTREAM = 'agentes.chat';
export const IDIOMA_PADRAO = 'pt-BR';
export const COR_UPSTREAM = { agent: '#0063d1', agent2: '#3d8bff', soft: '#e3eefd' };
export const PASTA_ICONES = fileURLToPath(new URL('./icones/', import.meta.url));
// Ícones dos conectores que a marca acrescenta (os presets novos de SERVIDOR), servidos em /connectors/<arquivo>.
export const PASTA_CONECTORES = fileURLToPath(new URL('./conectores/', import.meta.url));
export const PASTA_RUNNER = fileURLToPath(new URL('./runner/', import.meta.url));
export const RUNNER = 'runner/agentes-runner.mjs';
// Imagens do runner: a variável base64 do bundle e o arquivo de marca/runner/ que entra no lugar.
export const RUNNER_IMAGENS = [['desktop_wallpaper_png_default', 'desktop-wallpaper.png'], ['desktop_mark_png_default', 'desktop-mark.png']];
// Textos do runner que a pessoa vê, com quantas vezes aparecem no runner da v0.1.29; "agentes.chat" vira o nome.
export const RUNNER_TEXTOS = [
  ['"Name=agentes.chat"', 1],
  ['which agentes.chat fetches', 1],
  ['run the agentes.chat installer', 1],
  ['return say([`agentes.chat ${title}`])', 1],
  ['m agentes.chat \\x1B[0m` : "agentes.chat"', 1],
  ['The connection to agentes.chat dropped', 1],
  ['lost its connection to agentes.chat', 3],
  ['not connected to agentes.chat right now', 1],
  ['"agentes.chat did not answer in time."', 1],
  ['"agentes.chat answered something unexpected."', 1],
  ['"agentes.chat stopped on the computer"', 1],
  ['"agentes.chat isn\'t running on this computer', 1],
  ['"agentes.chat stopped before it opened', 1],
  ['en: "agentes.chat wants to put Xcode in use to connect iPhones."', 1],
  ['"pt-BR": "O agentes.chat quer colocar o Xcode em uso para conectar iPhones."', 1],
  ['es: "agentes.chat quiere usar Xcode para conectar iPhones."', 1],
  ['fr: "agentes.chat veut utiliser Xcode pour connecter des iPhone."', 1],
  ['de: "agentes.chat möchte Xcode verwenden, um iPhones zu verbinden."', 1],
  ['it: "agentes.chat vuole usare Xcode per collegare gli iPhone."', 1],
  ['nl: "agentes.chat wil Xcode gebruiken om iPhones te verbinden."', 1],
  ['ja: "agentes.chat が iPhone を接続するために Xcode を使おうとしています。"', 1],
  ['ko: "agentes.chat에서 iPhone을 연결하기 위해 Xcode를 사용하려고 해요."', 1],
  ['"zh-Hans": "agentes.chat 想要使用 Xcode 来连接 iPhone。"', 1],
  ['id: "agentes.chat ingin memakai Xcode untuk menghubungkan iPhone."', 1],
  ['tr: "agentes.chat, iPhone\'ları bağlamak için Xcode\'u kullanmak istiyor."', 1],
  ['pl: "agentes.chat chce użyć Xcode, aby połączyć iPhone\'y."', 1],
  ['ru: "agentes.chat хочет использовать Xcode, чтобы подключать iPhone."', 1],
];
// Troca no texto do runner as imagens (Map variável → PNG) e os RUNNER_TEXTOS, cada um na contagem esperada.
export function marcarRunner(texto, nome, imagens) {
  const falhas = [];
  let novo = texto;
  for (const [variavel, png] of imagens) {
    const padrao = new RegExp(`(var ${variavel} = ")[A-Za-z0-9+/=]+"`, 'g');
    const achados = contar(novo, padrao);
    if (achados !== 1) falhas.push(`${variavel} achado ${achados} vezes (esperado 1)`);
    else novo = novo.replace(padrao, (_, inicio) => `${inicio}${png.toString('base64')}"`);
  }
  for (const [trecho, esperado] of RUNNER_TEXTOS) {
    const achados = novo.split(trecho).length - 1;
    if (achados !== esperado) falhas.push(`${trecho} achado ${achados} vezes (esperado ${esperado})`);
    else novo = novo.replaceAll(trecho, () => trecho.replaceAll(NOME_UPSTREAM, nome));
  }
  return { texto: novo, falhas };
}
const WEB = join('apps', 'web', 'dist');
const EMAIL = join('packages', 'engine', 'src', 'email');
// Onde ficam as cópias dos arquivos do servidor, dentro do destino, e a raiz do app na imagem.
const SERVIDOR_DIR = 'server';
const RAIZ_APP = '/app';
const TEMPORARIO = '.marca-tmp-';
// Os pré-comprimidos do dist, regerados para cada arquivo alterado: brotli no nível máximo e gzip 9, sem data no
// cabeçalho, para que rodar de novo dê os mesmos bytes.
const COMPRESSORES = [
  ['.br', (bytes) => brotliCompressSync(bytes, { params: { [zlib.BROTLI_PARAM_QUALITY]: zlib.BROTLI_MAX_QUALITY, [zlib.BROTLI_PARAM_SIZE_HINT]: bytes.length } })],
  ['.gz', (bytes) => gzipSync(bytes, { level: 9 })],
];

// Cache dos arquivos de assets/: o app os serve com `Cache-Control: public, max-age=31536000, immutable`
// (apps/server/src/app.ts), e o nome leva o hash do upstream. Alterado com o mesmo nome, um arquivo nunca chega a quem
// já tem o original (ou a marca anterior) no navegador. Cada arquivo de assets/ que a marca altera ganha outro hash, e
// quem o cita pelo nome (os imports `./X.js`, o `__vite__mapDeps` com `assets/X.js`, o `/assets/X` dos HTML) muda
// junto; se também é de assets/, é renomeado, em cadeia, até os HTML (servidos com no-cache). O hash novo vem do
// conteúdo de todos os alterados pela marca: qualquer mudança dela dá nomes novos, e rodar de novo dá os mesmos. A linha
// do sourceMappingURL sai depois (tirarMapas) e não conta como alteração para o nome: um chunk que só a perde fica com
// o nome da imagem. Uma página aberta antes do deploy pede um nome que não existe mais: o servidor responde 404 em
// /assets/* e o app recarrega sozinho (`vite:preloadError`, apps/web/src/main.tsx).
const ASSET_COM_HASH = /^(assets\/.+)-[A-Za-z0-9_-]{8}(\.(?:js|css))$/;
export const CITACAO_DE_ASSET = /[\w.$~-]+-[A-Za-z0-9_-]{8}\.(?:js|css)(?![\w.])/g;

// Renomeia em `saida` (caminho -> {bytes, alterado}); devolve {nome na origem: nome novo} em posix.
export function renomearAlterados(saida, arquivosOrigem, falhar) {
  const naOrigem = new Set(arquivosOrigem.map(paraPosix));
  const chave = new Map([...saida.keys()].map((arquivo) => [paraPosix(arquivo), arquivo]));
  const renomeavel = (posix) => naOrigem.has(posix) && ASSET_COM_HASH.test(posix);
  const porNome = new Map([...chave.keys()].filter(renomeavel).map((posix) => [posix.slice(posix.lastIndexOf('/') + 1), posix]));
  // Quem cita quem: cada arquivo renomeável -> os arquivos de texto que o citam pelo nome.
  const textos = new Map();
  const citadoPor = new Map();
  for (const [posix, arquivo] of chave) {
    if (!/\.(?:js|css|html)$/.test(posix)) continue;
    const texto = saida.get(arquivo).bytes.toString('utf8');
    textos.set(posix, texto);
    for (const [nome] of texto.matchAll(CITACAO_DE_ASSET)) {
      const citado = porNome.get(nome);
      if (!citado || citado === posix) continue;
      if (!citadoPor.has(citado)) citadoPor.set(citado, new Set());
      citadoPor.get(citado).add(posix);
    }
  }
  const alterados = [...chave].filter(([posix, arquivo]) => renomeavel(posix) && saida.get(arquivo).alterado).map(([posix]) => posix).sort();
  const resumo = createHash('sha256');
  for (const posix of alterados) resumo.update(posix).update('\0').update(saida.get(chave.get(posix)).bytes);
  const digest = resumo.digest();
  const renomear = new Set(alterados);
  const tocados = new Set();
  const fila = [...alterados];
  while (fila.length) {
    for (const quem of citadoPor.get(fila.pop()) ?? []) {
      tocados.add(quem);
      if (renomeavel(quem) && !renomear.has(quem)) {
        renomear.add(quem);
        fila.push(quem);
      }
    }
  }
  const novos = {};
  const nomes = new Map();
  for (const posix of [...renomear].sort()) {
    const [, base, extensao] = ASSET_COM_HASH.exec(posix);
    const hash = createHash('sha256').update(digest).update(posix).update(saida.get(chave.get(posix)).bytes).digest('base64url').slice(0, 8);
    const novo = `${base}-${hash}${extensao}`;
    if (chave.has(novo)) falhar(`cache: ${novo} (novo nome de ${posix}) já existe no dist`);
    novos[posix] = novo;
    nomes.set(posix.slice(posix.lastIndexOf('/') + 1), novo.slice(novo.lastIndexOf('/') + 1));
  }
  for (const posix of tocados) {
    const texto = textos.get(posix);
    const novo = texto.replace(CITACAO_DE_ASSET, (nome) => nomes.get(nome) ?? nome);
    if (novo !== texto) saida.set(chave.get(posix), { bytes: Buffer.from(novo, 'utf8'), alterado: true });
  }
  for (const [posix, novo] of Object.entries(novos)) {
    const arquivo = chave.get(posix);
    const alvo = novo.split('/').join(sep);
    saida.set(alvo, { bytes: saida.get(arquivo).bytes, alterado: true });
    saida.delete(arquivo);
    // O .br e o .gz do nome novo saem do arquivo novo, no passo dos pré-comprimidos; os do nome velho não vão.
    for (const [extensao] of COMPRESSORES) {
      if (!saida.has(arquivo + extensao)) continue;
      saida.delete(arquivo + extensao);
      saida.set(alvo + extensao, { bytes: null, alterado: true });
    }
  }
  return novos;
}

// O dist traz um .map ao lado de cada chunk e, na última linha do chunk, o `//# sourceMappingURL=<chunk>.map` que o
// aponta. Em `saida`, depois do renomearAlterados (a linha cita o nome da imagem, que nenhuma citação de asset casa): os
// .map saem, e cada .js/.css perde a linha e fica alterado, para o .br e o .gz saírem do arquivo novo. Quem tem no
// cache um chunk de mesmo nome ainda com a linha só pede o .map com as ferramentas do navegador abertas, e leva 404.
// Linha fora do fim, ou que aponta para um .map que a imagem não tem: falha (o upstream mudou o build).
const MAPA = /\.map(?:\.br|\.gz)?$/;
const LINHA_DO_MAPA = /\n\/\/# sourceMappingURL=([^\s/]+\.map)\n?$/;
export function tirarMapas(saida, arquivosOrigem, falhar) {
  const naOrigem = new Set(arquivosOrigem.map(paraPosix));
  const resultado = { arquivos: 0, linhas: 0 };
  for (const [arquivo, item] of [...saida]) {
    const posix = paraPosix(arquivo);
    if (MAPA.test(posix)) {
      saida.delete(arquivo);
      resultado.arquivos++;
      continue;
    }
    if (!/\.(?:js|css)$/.test(posix)) continue;
    const texto = item.bytes.toString('utf8');
    if (!texto.includes('sourceMappingURL')) continue;
    const linha = LINHA_DO_MAPA.exec(texto);
    const mapa = linha && `${posix.slice(0, posix.lastIndexOf('/') + 1)}${linha[1]}`;
    const novo = linha ? texto.slice(0, linha.index) : texto;
    if (!linha || novo.includes('sourceMappingURL')) falhar(`web/${posix}: sourceMappingURL fora da última linha`);
    else if (!naOrigem.has(mapa)) falhar(`web/${posix}: aponta para ${mapa}, que não existe no dist`);
    else {
      saida.set(arquivo, { bytes: Buffer.from(novo, 'utf8'), alterado: true });
      resultado.linhas++;
    }
  }
  return resultado;
}

const NOME = /agentes\.chat/g;
// Antes: letra/dígito ASCII, ponto, @, barra, =, $, # ou hífen (app.agentes.chat, x@agentes.chat,
// https://agentes.chat, name=agentes.chat). Depois: letra/dígito ASCII, _ ou / (agentes.chat/download),
// ou ponto seguido de letra (agentes.chat.app). Letras não ASCII colam no nome em japonês e coreano: texto.
const ANTES_IDENTIFICADOR = /[A-Za-z0-9_.@/=$#-]/;
const DEPOIS_IDENTIFICADOR = /^(?:[A-Za-z0-9_/]|\.[A-Za-z])/;
const DEPOIS_CLOUD = /^[ \u00a0]Cloud\b/;
// Chaves cujo valor fica igual, com o motivo: a atribuição do NOTICE e o agentes.chat como app de origem de uma
// importação (onboarding e Configurações, não este produto).
const MOTIVO_CHAVE = { basedOn: 'atribuição', copyright: 'atribuição', agenteschatName: 'outro app' };
const CHAVE_PROTEGIDA = new RegExp(`\\b(${Object.keys(MOTIVO_CHAVE).join('|')})"?\\s*:\\s*(["'\`])`, 'g');
// Contados antes e depois em todo arquivo de texto mexido: têm de bater.
export const IDENTIFICADORES = {
  'url/domínio/endereço': /(?:[A-Za-z0-9_-]\.|\/\/|@)agentes\.chat|agentes\.chat(?:\/|\.[A-Za-z])/g,
  agentes_locale: /agentes_locale/g,
  'agentes.theme': /agentes\.theme/g,
  'agentes.locale': /agentes\.locale/g,
  'chat.agentes/': /chat\.agentes\//g,
  '@agenteschat/': /@agenteschat\//g,
  AGENTES_: /AGENTES_/g,
};
// O nome do produto que o título da aba troca pelo de um host registrado (ADR 0194), compilado.
const PRODUTO_ABA = /([\w$]+)=`agentes\.chat`(?=[\s\S]{0,160}?\.replaceAll\(\1,)/g;
// Script de idioma: o atributo marca a injeção (rodar sobre a própria cópia não injeta de novo).
export const MARCA_IDIOMA = 'data-marca="idioma"';
const HEAD = /<head(?:\s[^>]*)?>/i;
// O sapo grande do unavailable.html, no lugar do horizonte e do spinner em pixels.
export const SAPO_INDISPONIVEL = '.sapo{display:block;width:96px;height:96px;border-radius:22%}';

// Trechos do front compilado trocados no lugar; cada `padrao` (global) tem de aparecer exatamente 1 vez
// somando os .js do dist (só os de caminho `arquivo`, quando há). `fonte` diz de onde vem o código, para
// revisar numa versão nova.
// O agente do produto (AgentAvatar name="agentes.chat", o quadrado azul com olhos) ao lado da pergunta.
const AVATAR_DO_PRODUTO = /([\w$]+)\.jsx\([\w$]+,\{name:`agentes\.chat`,size:`lg`(?:,[^{}()]*)?\}\)/g;
// O da página de entrada (AuthPage, desde a v0.1.31 no chunk workspace junto do Standing, que fica): o único com o estado
// `browser` (o login pelo navegador do app de computador) no `state`.
const AVATAR_DA_ENTRADA = /([\w$]+)\.jsx\([\w$]+,\{name:`agentes\.chat`,size:`lg`,state:[\w$]+\|\|[\w$]+===`browser`[^{}()]*\}\)/g;
// Vira o sapo do mesmo tamanho (.auth__ask .ac-avatar: 32 px); num host registrado (ADR 0194: o servidor
// marca o <html> com data-host) fica o original.
const sapoNoLugar = (original, jsx) => `(document.documentElement.hasAttribute(\`data-host\`)?${original}:${jsx}.jsx(\`img\`,{src:\`/favicon.svg\`,alt:\`\`,className:\`auth__sapo\`,width:32,height:32,style:{flex:\`none\`,width:32,height:32},"aria-hidden":!0}))`;
// Passo "Conecte uma IA" do cadastro (issue 8): a IA do workspace vem do pacote Bora.Bot, com a chave da empresa
// ligada pela equipe (`bora adota-chave`). O card abre o WhatsApp do Ary (o do cartão Bora.bot do "Conectar uma IA",
// que some nesta tela: CADASTRO_COM_CARD) e conclui o passo pelo "Conectar depois" do upstream; as outras opções
// ficam abaixo, sob um rótulo. Só pt-BR e en (o <html lang> que o app grava); num host registrado fica o original.
export const TEXTOS_BORA_IA = {
  'pt-BR': {
    titulo: 'Bora.Bot (créditos)',
    texto: 'IA do pacote Bora.Bot, ligada pela equipe.',
    tag: 'Pacote do mês',
    outras: 'Ou conecte outra IA',
  },
  en: {
    titulo: 'Bora.Bot (credits)',
    texto: 'AI from your Bora.Bot plan, set up by the team.',
    tag: "This month's plan",
    outras: 'Or connect another AI',
  },
};
const noIdioma = (textos, chave) => `(document.documentElement.lang.startsWith(\`pt\`)?\`${textos['pt-BR'][chave]}\`:\`${textos.en[chave]}\`)`;
const textoBora = (chave) => noIdioma(TEXTOS_BORA_IA, chave);
const cardBora = (jsx, saindo, depois) => `document.documentElement.hasAttribute(\`data-host\`)?null:${jsx}.jsx(\`div\`,{className:\`onb__answer onb-ai__bora\`,children:${jsx}.jsxs(\`div\`,{className:\`arrival-opts\`,children:[${jsx}.jsxs(\`button\`,{type:\`button\`,className:\`ac-option\`,disabled:${saindo},onClick:()=>{window.open(\`${WHATSAPP_BORA}\`,\`_blank\`,\`noopener\`);${depois}()},children:[${jsx}.jsx(\`span\`,{className:\`arrival-opts__tile\`,"aria-hidden":\`true\`,children:${jsx}.jsx(\`img\`,{src:\`/favicon.svg\`,alt:\`\`,width:32,height:32})}),${jsx}.jsxs(\`span\`,{className:\`ac-option__text\`,children:[${jsx}.jsx(\`span\`,{className:\`ac-option__title\`,children:${textoBora('titulo')}}),${jsx}.jsx(\`span\`,{className:\`ac-option__desc\`,children:${textoBora('texto')}})]}),${jsx}.jsx(\`span\`,{className:\`arrival-opts__tag\`,children:${textoBora('tag')}})]}),${jsx}.jsx(\`p\`,{className:\`arrival-opts__label\`,children:${textoBora('outras')}})]})})`;
// No passo do cadastro (rota /onboarding, fora de host registrado) o card acima já é o Bora: o cartão Bora.bot do
// ConnectChoices não aparece ali, para não haver dois. Nos outros "Conectar uma IA" do app, aparece.
const CADASTRO_COM_CARD = `(document.location?.pathname.startsWith(\`/onboarding\`)&&!document.documentElement.hasAttribute(\`data-host\`))`;
// Uso em créditos (como no agentic.bora.bot: a empresa vê créditos, nunca US$, chave ou provedor). O painel de
// Configurações › IA e uso lê do `bora` (GET /bora/creditos.json?org=, com o cookie do chat; agentic-platform PR 43) o
// formato da página de créditos do onboarding e leva a ela pelo link. Só pt-BR e en; num host registrado, nada muda. O
// host é agentic.aryrabelo.com: hoje agentic.bora.bot resolve para o Hostinger (85.31.63.34), sem certificado e com 404
// em /comecar; volte a ele só depois da troca de DNS.
export const CREDITOS_BORA = 'https://agentic.aryrabelo.com/comecar/creditos';
export const TEXTOS_CREDITOS = {
  'pt-BR': {
    titulo: 'Créditos e limites',
    texto: 'Total, usados, saldo, os limites de 5 horas e de 7 dias e o gasto de cada dia dos créditos Bora.Bot da empresa.',
    link: 'Ver créditos e limites',
    lateral: 'Créditos Bora.Bot: ver o uso',
  },
  en: {
    titulo: 'Credits and limits',
    texto: "Your company's Bora.Bot credits: total, used, balance, the 5-hour and 7-day limits and the spend of each day.",
    link: 'See credits and limits',
    lateral: 'Bora.Bot credits: see usage',
  },
};
// Preenche o painel (o <div> do card, por ref) com o que o `bora` devolve: aviso de pausa, os cards (rótulo e valor, já
// em créditos ou %), as janelas com barra, o gasto por dia (`dias`, opcional, hoje primeiro, mesma forma das janelas)
// e a hora do dado. Só DOM e textContent, fora da árvore do React (o <div> não
// tem filhos dele). Qualquer resposta que não seja 200 com `ok` (401, 204 sem empresa unificada, 503 sem dado) ou erro
// de rede deixa o painel vazio: fica o card com o link, como na fase 1. Vai inteira para o bundle (toString): nada de
// fora da função.
// `compacto` (a barra lateral, com o `org` do OrgProvider): o <a> fica escondido até chegar 200 com `ok`, e então mostra
// só o saldo (o card "Saldo"/"Balance", senão o último) e a janela de 5 h (a que cita 5, senão a primeira) com barra.
// Sem dado, continua escondido: nada de link vazio na lateral.
export function preencherCreditos(caixa, compacto, orgDado) {
  const org = orgDado || /\/org\/([^/]+)/.exec(location.pathname)?.[1];
  if (!caixa || !org || caixa.dataset.creditos === org) return undefined;
  caixa.dataset.creditos = org;
  // O .sidebar__item tem display próprio, que vence o atributo hidden: o display some junto.
  const mostrar = (sim) => {
    caixa.hidden = !sim;
    caixa.style.display = sim ? 'grid' : 'none';
  };
  if (compacto) mostrar(false);
  return fetch('/bora/creditos.json?org=' + encodeURIComponent(org), { credentials: 'same-origin', headers: { accept: 'application/json' } })
    .then((resposta) => (resposta.status === 200 ? resposta.json() : null))
    .then((dados) => {
      if (!dados || dados.ok !== true || caixa.dataset.creditos !== org) return;
      const doc = caixa.ownerDocument;
      const lang = doc.documentElement.lang || 'pt-BR';
      const novo = (tag, classe, texto) => {
        const elemento = doc.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined && texto !== null) elemento.textContent = String(texto);
        return elemento;
      };
      const partes = [];
      const linha = (rotulo, valor, classeValor) => {
        const nome = novo('span', 'connector-row__name', rotulo);
        nome.style.flex = '1 1 auto';
        const elemento = novo('div', 'connector-row');
        elemento.append(nome, novo('span', classeValor, valor));
        return elemento;
      };
      const medida = (item) => {
        const pct = Math.round(Math.max(0, Math.min(1, Number(item.fracao) || 0)) * 100);
        const bloco = novo('div');
        bloco.style.display = 'grid';
        bloco.style.gap = '4px';
        const cabeca = linha(item.titulo, item.texto, 'small muted tabular');
        const medidor = novo('div', 'ac-meter');
        medidor.setAttribute('role', 'meter');
        medidor.setAttribute('aria-label', String(item.titulo));
        medidor.setAttribute('aria-valuemin', '0');
        medidor.setAttribute('aria-valuemax', '100');
        medidor.setAttribute('aria-valuenow', String(pct));
        const barra = novo('div', 'ac-meter__bar');
        barra.style.width = pct + '%';
        if (pct > 0) barra.style.minWidth = '6px';
        medidor.append(barra);
        bloco.append(cabeca, medidor);
        return bloco;
      };
      const cards = dados.cards || [];
      const janelas = dados.janelas || [];
      if (compacto) {
        const saldo = cards.find(([rotulo]) => /saldo|balance/i.test(String(rotulo))) || cards.at(-1);
        const janela = janelas.find((item) => /5/.test(String(item.titulo))) || janelas[0];
        if (!saldo && !janela) return;
        if (saldo) partes.push(linha(saldo[0], saldo[1], 'tabular'));
        if (janela) partes.push(medida(janela));
        caixa.replaceChildren(...partes);
        mostrar(true);
        return;
      }
      if (dados.aviso) partes.push(novo('p', 'small', dados.aviso));
      const linhas = novo('div');
      for (const [rotulo, valor] of cards) linhas.append(linha(rotulo, valor, 'tabular'));
      partes.push(linhas);
      for (const janela of janelas) partes.push(medida(janela));
      if (Array.isArray(dados.dias) && dados.dias.length > 0) {
        const titulo = novo('p', 'small', lang.startsWith('pt') ? 'Por dia' : 'By day');
        titulo.style.fontWeight = '600';
        titulo.style.margin = '4px 0 0';
        partes.push(titulo);
        for (const dia of dados.dias) partes.push(medida(dia));
      }
      const quando = new Date(dados.atualizado);
      if (dados.atualizado && !Number.isNaN(quando.getTime())) {
        const hora = quando.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
        partes.push(novo('p', 'small muted', (lang.startsWith('pt') ? 'Atualizado às ' : 'Updated at ') + hora));
      }
      caixa.replaceChildren(...partes);
    })
    .catch(() => {
      if (caixa.dataset.creditos === org) caixa.dataset.creditos = '';
    });
}
// O bloco da barra lateral: o Link do router para Configurações › IA e uso › Uso do workspace, com chave por workspace
// (cada um monta o seu <a> e faz a sua leitura) e o mesmo preencherCreditos em modo compacto. Fora do trilho recolhido;
// num host registrado, nada.
const creditosNaLateral = (jsx, link, org) => `!document.documentElement.hasAttribute(\`data-host\`)&&${jsx}.jsx(${link},{to:\`/org/$orgId/settings/$section\`,params:{orgId:${org},section:\`usage\`},className:\`sidebar__item bora-creditos-lateral\`,style:{gap:4,height:\`auto\`,padding:\`8px 10px\`},title:${noIdioma(TEXTOS_CREDITOS, 'lateral')},"aria-label":${noIdioma(TEXTOS_CREDITOS, 'lateral')},ref:e=>{(${preencherCreditos})(e,!0,${org})}},\`bora-creditos-\${${org}}\`)`;
const cardCreditos = (jsx, card, cabecalho) => `document.documentElement.hasAttribute(\`data-host\`)?null:${jsx}.jsxs(${card},{"aria-labelledby":\`sec-creditos-bora\`,children:[${jsx}.jsx(${cabecalho},{id:\`sec-creditos-bora\`,icon:\`chart\`,title:${noIdioma(TEXTOS_CREDITOS, 'titulo')},subtitle:${noIdioma(TEXTOS_CREDITOS, 'texto')}}),${jsx}.jsx(\`div\`,{className:\`bora-creditos\`,style:{display:\`grid\`,gap:12},ref:e=>{(${preencherCreditos})(e)}}),${jsx}.jsx(\`a\`,{className:\`ac-link\`,href:\`${CREDITOS_BORA}\`,target:\`_blank\`,rel:\`noopener\`,children:${noIdioma(TEXTOS_CREDITOS, 'link')}})]},\`creditos-bora\`)`;
// Quem pode ver chaves (manage_credentials, o dono e os admins): o OrgProvider liga este atributo no <html> a cada
// workspace aberto, e o que só eles veem (o preço em US$ dos modelos) o lê. O Gestor do `bora` e os membros não o têm.
export const ATRIBUTO_CHAVES = 'data-bora-chaves';
// O workspace aberto tem créditos (marcarCreditos, abaixo): o que é desenhado sem passar por uma resposta da API de um
// workspace (o preço dos modelos, o Jev, um card que chega em tempo real) o lê no render.
export const ATRIBUTO_CREDITOS = 'data-bora-creditos';
const COM_CREDITOS = `document.documentElement.hasAttribute(\`${ATRIBUTO_CREDITOS}\`)`;
// O preço em US$ dos modelos: só para quem vê chaves, e nunca num workspace com créditos (tokens por modelo vezes o
// preço dariam o gasto). Num host registrado, sempre.
const PRECO_ESCONDIDO = `!document.documentElement.hasAttribute(\`data-host\`)&&(!document.documentElement.hasAttribute(\`${ATRIBUTO_CHAVES}\`)||${COM_CREDITOS})`;
// Uso em créditos sem US$: num workspace com créditos Bora.Bot, ninguém (nem o dono nem os admins) vê dólar em
// Configurações › IA e uso. Créditos = /bora/creditos.json?org= responde qualquer coisa menos 204 (o `bora` dá 204 a
// quem não tem empresa unificada, como o workspace de chave própria, que fica como o upstream); até a resposta chegar,
// ou com erro de rede, o US$ fica escondido. Uma leitura por workspace, guardada em globalThis: `esperar` devolve a
// promessa (para os dados), senão o valor já sabido (para o render). Num host registrado, nunca. Vai inteira para o
// bundle (toString).
export function creditosDaOrg(org, esperar) {
  if (!org || document.documentElement.hasAttribute('data-host')) return esperar ? Promise.resolve(false) : false;
  const lidos = (globalThis.__boraCreditosDaOrg ??= {});
  if (!lidos[org]) {
    lidos[org] = fetch('/bora/creditos.json?org=' + encodeURIComponent(org), { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then((resposta) => resposta.status !== 204)
      .then(
        (sim) => {
          lidos['=' + org] = sim;
          return sim;
        },
        () => {
          delete lidos[org];
          return true;
        },
      );
  }
  return esperar ? lidos[org] : lidos['=' + org] !== false;
}
// A cada workspace aberto (o OrgProvider), o <html> ganha ATRIBUTO_CREDITOS na hora (até saber, sem US$) e o perde se
// o `bora` responder 204; outro workspace aberto no meio não é tocado pela resposta atrasada. `daOrg` é creditosDaOrg.
// Vai inteira para o bundle (toString).
export function marcarCreditos(org, daOrg) {
  const raiz = document.documentElement;
  globalThis.__boraOrgAberta = org;
  raiz.toggleAttribute('data-bora-creditos', daOrg(org));
  if (!org) return;
  daOrg(org, true).then((sim) => {
    if (globalThis.__boraOrgAberta === org) raiz.toggleAttribute('data-bora-creditos', sim);
  });
}
// Toda resposta da API de um workspace com créditos (`/api/app/organizations/<org>/…`), no formato que o servidor manda
// a quem não vê dinheiro: `money` falso e nenhum campo `usd`, `*Usd` ou `*UsdPer…`, em qualquer nível. O uso de uma
// pessoa (`/usage/people/<id>`) com dinheiro vira o de "Seu uso": cada valor em % do limite dela (sem limite, do total
// do mês), como o servidor calcula para um membro. As telas do upstream já desenham essa forma (tokens e %). Espera a
// leitura de créditos no máximo 4 s; depois disso, sem US$. `daOrg` é creditosDaOrg. Vai inteira para o bundle.
export function semUsdNaResposta(url, dados, daOrg) {
  const achado = /\/api\/app\/organizations\/([^/?#]+)(\/[^?#]*)?/.exec(String(url));
  if (!achado || !dados || typeof dados !== 'object') return dados;
  const espera = new Promise((pronto) => setTimeout(pronto, 4000, true));
  return Promise.race([daOrg(decodeURIComponent(achado[1]), true), espera]).then((sim) => {
    if (!sim) return dados;
    let resposta = dados;
    if (/^\/usage\/people\/[^/]+$/.test(achado[2] || '') && resposta.money === true) {
      const limite = resposta.limit || {};
      const base = limite.limitUsd != null ? limite.limitUsd : resposta.total;
      const pct = (valor) => (base > 0 ? Math.round((valor / base) * 1000) / 10 : 0);
      resposta = {
        ...resposta,
        limit: { percent: limite.percent, state: limite.state, requested: limite.requested, reachedAt: limite.reachedAt },
        total: pct(resposta.total),
        days: (resposta.days || []).map((dia) => ({ ...dia, agents: Object.fromEntries(Object.entries(dia.agents || {}).map(([id, v]) => [id, pct(v)])) })),
        agents: (resposta.agents || []).map((agente) => ({ ...agente, amount: pct(agente.amount) })),
        recent: (resposta.recent || []).map((linha) => ({ ...linha, amount: pct(linha.amount) })),
      };
    }
    const limpar = (valor) => {
      if (Array.isArray(valor)) return valor.map(limpar);
      if (!valor || typeof valor !== 'object') return valor;
      const limpo = {};
      for (const [chave, item] of Object.entries(valor)) if (chave !== 'usd' && !/Usd$|UsdPer/.test(chave)) limpo[chave] = limpar(item);
      if ('money' in limpo) limpo.money = false;
      return limpo;
    };
    return limpar(resposta);
  });
}
const CREDITOS_DA_ORG = `(${creditosDaOrg})`;
export function trechosFront(nome) {
  return [
    {
      id: 'logo-nome',
      fonte: 'packages/ui/src/components/Logo.tsx (Logo, aria-label)',
      padrao: /([\w$]+)=[\w$]+\?`agentes\.chat`:`agentes`/g,
      troca: (_, variavel) => `${variavel}=\`${nome}\``,
    },
    {
      id: 'logo-palavra',
      fonte: 'packages/ui/src/components/Logo.tsx (Logo, "agentes" e ".chat")',
      padrao: /[\w$]+\?([\w$]+)\.jsxs\(`span`,\{className:`ac-logo__word`,"aria-hidden":`true`,children:\[\1\.jsx\(`span`,\{children:`agentes`\}\),\1\.jsx\(`span`,\{className:`ac-logo__chat`,children:[\w$]+\}\)\]\}\):(\1\.jsx\(`span`,\{"aria-hidden":`true`,children:)`agentes`\}\)/g,
      troca: (_, jsx, abertura) => `${abertura}\`${nome}\`})`,
    },
    {
      // O agente em SVG vira o sapo; o resto da função (memo do React) fica igual e sem uso.
      id: 'logo-marca',
      fonte: 'packages/ui/src/components/Logo.tsx (LogoMark)',
      padrao: /([\w$]+)\.jsxs\(`svg`,\{viewBox:`0 0 32 32`,className:([\w$]+),style:([\w$]+),role:[\w$]+,"aria-label":([\w$]+),"aria-hidden":([\w$]+),children:\[[\w$]+,[\w$]+,[\w$]+,[\w$]+\]\}\)/g,
      troca: (_, jsx, classe, estilo, rotulo, oculto) => `${jsx}.jsx(\`img\`,{src:\`/favicon.svg\`,alt:${rotulo}??\`\`,className:${classe},style:${estilo},"aria-hidden":${oculto}})`,
    },
    {
      id: 'sapo-entrada',
      fonte: 'apps/web/src/pages/AuthPage.tsx (AgentAvatar ao lado da pergunta: entrar, cadastro, esqueci a senha)',
      arquivo: /^assets\/workspace-[\w-]{8}\.js$/,
      padrao: AVATAR_DA_ENTRADA,
      troca: sapoNoLugar,
    },
    {
      id: 'sapo-convite',
      fonte: 'apps/web/src/pages/InvitePage.tsx (Host sem agente: o rosto do produto)',
      arquivo: /^assets\/invite\._token-[\w-]{8}\.js$/,
      padrao: AVATAR_DO_PRODUTO,
      troca: sapoNoLugar,
    },
    {
      id: 'sapo-nova-senha',
      fonte: 'apps/web/src/pages/ResetPasswordPage.tsx (AgentAvatar ao lado da pergunta)',
      arquivo: /^assets\/reset-password-[\w-]{8}\.js$/,
      padrao: AVATAR_DO_PRODUTO,
      troca: sapoNoLugar,
    },
    {
      // Os bonecos do céu no rodapé das telas de entrada (o SPRITE do agente): nenhum no endereço principal,
      // os 6 de antes num host registrado. Os outros céus do app, no mesmo chunk, não mudam.
      id: 'ceu-entrada-sem-bonecos',
      fonte: 'apps/web/src/components/Sky.tsx (AuthHorizon, sprites: 6)',
      arquivo: /^assets\/Sky-[\w-]{8}\.js$/,
      padrao: /(\{pixel:4,surface:`--bg`,palette:[\w$]+,body:[\w$]+,near:0,ceil:\.3,light:\.06,)sprites:6(,clear:[\w$]+,)/g,
      troca: (_, antes, depois) => `${antes}sprites:document.documentElement.hasAttribute(\`data-host\`)?6:0${depois}`,
    },
    {
      // Os filhos do passo "Conecte uma IA" do cadastro: [AiStep, diálogo do "Conectar depois"] vira [card Bora.Bot,
      // AiStep, diálogo]. Desde a v0.1.19 o AiStep é só as escolhas, e o "Conectar depois" é do OnboardingPage: um botão
      // do rodapé que pergunta antes, e o "Pular" do diálogo chama finishAi (desde a v0.1.27 dentro de uma arrow que
      // antes conta o `onboarding_ai_skipped` da análise de produto). O card chama o mesmo finishAi, desabilitado
      // enquanto ele roda (o `loading` do botão do diálogo).
      id: 'bora-no-passo-ia',
      fonte: 'apps/web/src/pages/OnboardingPage.tsx (passo ai: <AiStep> e o diálogo do "Conectar depois", finishAi)',
      arquivo: /^assets\/onboarding-[\w-]{8}\.js$/,
      padrao: /(children:\[)(([\w$]+)\.jsx\([\w$]+,\{orgId:[\w$]+,agents:[\w$]+,onConnected:[\w$]+=>\{(?:[^{}]|\{[^{}]*\})*\}\}\),\3\.jsx\([\w$]+,\{open:[\w$]+,onOpenChange:[\w$]+,title:[\w$]+\(`onboarding\.flow\.ai\.skipTitle`\)[\s\S]{0,400}?\3\.jsx\([\w$]+,\{loading:([^,{}]+),disabled:[^,{}]+,onClick:\(\)=>\{[\w$]+\.track\(`onboarding_ai_skipped`\),([\w$]+)\(\)\},children:[\w$]+\(`onboarding\.flow\.ai\.skipGo`\))/g,
      troca: (_, antes, resto, jsx, saindo, depois) => `${antes}${cardBora(jsx, saindo, depois)},${resto}`,
    },
    {
      // Sem escolha no aparelho nem no servidor, o app segue o "automático": aqui é pt-BR, não o navegador.
      id: 'idioma-automatico',
      fonte: 'apps/web/src/i18n/index.ts (detectedLocale)',
      padrao: /([\w$]+)=\(([\w$]+)=([\w$]+)\(\)\)=>[\w$]+\(\2\)\?\?`en`/g,
      troca: (_, funcao, idiomas, navegador) => `${funcao}=(${idiomas}=${navegador}())=>\`${IDIOMA_PADRAO}\``,
    },
    {
      // O OpenCode grátis (`zen`) sai; Claude e ChatGPT saem do topo e vão para trás do botão recolhido, com os outros.
      id: 'conectar-ordem',
      fonte: 'apps/web/src/components/arrival/ConnectChoices.tsx (FIRST, FREE, OTHERS)',
      padrao: /([\w$]+)=\[`claude`,`chatgpt`\],([\w$]+)=`zen`,([\w$]+)=([\w$]+)\.filter\(([\w$]+)=>!\1\.includes\(\5\)&&\5!==\2\)/g,
      troca: (_, primeiros, gratis, outros, planos, e) => `${primeiros}=[],${gratis}=\`zen\`,${outros}=${planos}.filter(${e}=>${e}!==${gratis})`,
    },
    {
      // As options [...FIRST, ...(aberto ? OTHERS : [Outras]), ...chave, grátis] viram [Bora.bot, ...(aberto ? OTHERS :
      // [Avançado]), ...(aberto ? chave : [])] (desde a v0.1.18 o ConnectChoices devolve um <OptionLinks>, e cada
      // option é um objeto; desde a v0.1.19, em linhas planas, `flat`). Cada uma é reconhecida pela própria definição no
      // chunk (o item `others`, FIRST.map, mayAddKey ? [`key`] : []), então outra ordem no upstream dá 0 achados. No
      // cadastro (CADASTRO_COM_CARD) o Bora.bot sai.
      id: 'conectar-cartao-bora',
      fonte: 'apps/web/src/components/arrival/ConnectChoices.tsx (as options do <OptionLinks className="arrival-opts"> devolvido)',
      arquivo: /^assets\/ConnectChoices-[\w-]{8}\.js$/,
      padrao: /(([\w$]+)=\{value:`others`,[\s\S]{0,300}?onSelect:[\w$]+\},([\w$]+)=[\w$]+\.map\([\w$]+\),([\w$]+)(?:,[\w$]+)*;[\s\S]{0,300}?\(\4=[\w$]+\?\[[\w$]+\(`key`,[\s\S]{0,1500}?([\w$]+)\.jsx\([\w$]+,\{(?:flat:!0,)?className:`arrival-opts`,options:\[)\.\.\.\3,\.\.\.([\w$]+)\?([\w$]+\.map\([\w$]+\)):\[\2\],\.\.\.\4,[\w$]+\]\}\)/g,
      troca: (_, inicio, outros, _primeiros, chave, jsx, aberto, planos) => `${inicio}...(${CADASTRO_COM_CARD}?[]:[${itemBora(jsx)}]),...${aberto}?${planos}:[${outros}],...${aberto}?${chave}:[]]})`,
    },
    {
      // O provedor de chave de API `openrouter` (packages/client/src/lib/providers.ts): só o nome visível, masculino
      // em português ("do Bora.bot"); id, placeholder, padrão da chave e links ficam.
      id: 'provedor-openrouter',
      fonte: 'packages/client/src/lib/providers.ts (PROVIDERS, openrouter)',
      padrao: /\{id:`openrouter`,label:`OpenRouter`,/g,
      troca: () => `{id:\`openrouter\`,label:\`${NOME_BORA}\`,masculine:!0,`,
    },
    {
      // Checklist do Lodi ("Penso com …", firstRunAiLabel): com a chave `openrouter` do workspace, "o Bora.Bot" em
      // pt (en: "Bora.Bot"). Aqui toda chave OpenRouter é a do pacote; o label da credencial não chega nessa função.
      id: 'penso-com-bora',
      fonte: 'packages/client/src/lib/setup-checklist.ts (firstRunAiLabel)',
      padrao: /([\w$]+)=\(([\w$]+),([\w$]+)\)=>\2\.kind===`agent`\?\3\?([\w$]+)\(\3\):null:\2\.text/g,
      troca: (_, funcao, pensa, fabricante, rotulo) => `${funcao}=(${pensa},${fabricante})=>${pensa}.kind===\`agent\`?${fabricante}?${fabricante}===\`openrouter\`?(document.documentElement.lang.startsWith(\`pt\`)?\`${PENSO_COM_BORA['pt-BR']}\`:\`${PENSO_COM_BORA.en}\`):${rotulo}(${fabricante}):null:${pensa}.text`,
    },
    {
      // O logo do provedor `openrouter` (chaves, "API do workspace", seletor de modelo, Modelos do Automático) vira o
      // sapo, como o nome (provedor-openrouter). As outras marcas ficam.
      id: 'logo-openrouter',
      fonte: 'packages/ui/src/components/ProviderLogo.tsx (PROVIDER_MARKS, openrouter)',
      arquivo: /^assets\/ProviderLogo-[\w-]{8}\.js$/,
      padrao: /openrouter:\{path:`[^`]*`\}/g,
      troca: () => 'openrouter:{image:`/favicon.svg`}',
    },
    {
      // A cada workspace aberto (o memo do valor do contexto, que só refaz quando a org, a pessoa ou, desde a v0.1.31, a
      // presença do workspace mudam), o <html> ganha ou perde ATRIBUTO_CHAVES conforme a permissão manage_credentials da
      // pessoa nele.
      id: 'chaves-no-html',
      fonte: 'apps/web/src/components/org-context.tsx (OrgProvider)',
      arquivo: /^assets\/toast-[\w-]{8}\.js$/,
      padrao: /(\{org:([\w$]+),me:([\w$]+),children:[\w$]+\}=[\w$]+,[\w$]+=[\w$]+\(\2\.id\),[\w$]+;[\w$]+\[0\]!==\3\|\|[\w$]+\[1\]!==\2\|\|[\w$]+\[2\]!==[\w$]+\?\()([\w$]+=\{org:\2,me:\3,presence:[\w$]+\},)/g,
      troca: (_, antes, org, _eu, valor) => `${antes}document.documentElement.toggleAttribute(\`${ATRIBUTO_CHAVES}\`,${org}?.permissions?.includes(\`manage_credentials\`)===!0),(${marcarCreditos})(${org}?.id,${CREDITOS_DA_ORG}),${valor}`,
    },
    {
      // "US$ x / US$ y por milhão de tokens" na descrição de cada modelo (Novo agente, Quem pensa, Automático, mão
      // direita), desde a v0.1.31 também a estimada (`modelDesc.estimated`): sem manage_credentials, ou num workspace
      // com créditos, a descrição fica vazia. Claude ("Equilibrado"…) e "Grátis" ficam.
      id: 'preco-modelo',
      fonte: 'packages/client/src/lib/brain-picker.ts (modelDescription)',
      arquivo: /^assets\/ProfileCard-[\w-]{8}\.js$/,
      padrao: /(let [\w$]+=[\w$]+=>new Intl\.NumberFormat\([\w$]+,\{maximumFractionDigits:2\}\)\.format\([\w$]+\);)(return [\w$]+\([\w$]+\.estimated\?`newAgent\.modelDesc\.estimated`:`newAgent\.modelDesc\.other`)/g,
      troca: (_, formato, retorno) => `${formato}if(${PRECO_ESCONDIDO})return\`\`;${retorno}`,
    },
    {
      // Configurações › IA e uso: o card "Créditos e limites" antes da "API do workspace", para todos os papéis. O
      // card e o cabeçalho são os do card "Gastos da API por tipo" logo depois, no mesmo chunk.
      id: 'creditos-no-uso',
      fonte: 'apps/web/src/pages/SettingsPage.tsx (UsageSection: usesApi && <ApiCard />)',
      arquivo: /^assets\/SettingsPage-[\w-]{8}\.js$/,
      padrao: /([\w$]+)=([\w$]+)&&([\w$]+)\.jsx\(([\w$]+),\{\}\)(,[\w$]+\[\d+\]=\2,[\w$]+\[\d+\]=\1\),[^?]*\?\([\w$]+=[\w$]+&&\3\.jsxs\(([\w$]+),\{"aria-labelledby":`sec-usage`,children:\[\3\.jsx\(([\w$]+),\{id:`sec-usage`)/g,
      troca: (achado, valor, usaApi, jsx, api, _resto, card, cabecalho) => achado.replace(`${valor}=${usaApi}&&${jsx}.jsx(${api},{})`, () => `${valor}=[${cardCreditos(jsx, card, cabecalho)},${usaApi}&&${jsx}.jsx(${api},{},\`api\`)]`),
    },
    {
      // Uso em créditos sem US$: "Gastos da API por tipo" e "Orçamento padrão" (só em US$, para quem tem view_usage) saem
      // num workspace com créditos. Fora do memo do React: a cada render lê o que já se sabe da org.
      id: 'uso-sem-gastos',
      fonte: 'apps/web/src/pages/SettingsPage.tsx (UsageSection: allowed = can(org, "view_usage") && usesApi)',
      arquivo: /^assets\/SettingsPage-[\w-]{8}\.js$/,
      padrao: /(\(([\w$]+)=[\w$]+\(([\w$]+),`view_usage`\)&&[\w$]+,(?:[\w$]+\[\d+\]=[\w$]+,)*[\w$]+\[\d+\]=\2\):\2=[\w$]+\[\d+\];let [\w$]+=\2)(?=,)/g,
      troca: (_, antes, _permitido, org) => `${antes}&&!${CREDITOS_DA_ORG}(${org}.id)`,
    },
    {
      // As abas do Uso: num workspace com créditos, quem tem view_usage fica como o membro, com "Seu uso" (em % do
      // limite dele) no lugar de Pessoas (gasto e limites de cada pessoa em US$).
      id: 'uso-sem-pessoas',
      fonte: 'apps/web/src/components/PeopleUsage.tsx (UsageTabs: money = can(org, "view_usage"))',
      arquivo: /^assets\/PeopleUsage-[\w-]{8}\.js$/,
      padrao: /(\(([\w$]+)=[\w$]+\(([\w$]+),`view_usage`\),[\w$]+\[\d+\]=\3,[\w$]+\[\d+\]=\2\);let [\w$]+=\2)(?=,)/g,
      troca: (_, antes, _calculado, org) => `${antes}&&!${CREDITOS_DA_ORG}(${org}.id)`,
    },
    {
      // Toda resposta da API de um workspace com créditos chega sem US$ (semUsdNaResposta): o Uso, a "API do
      // workspace", a página de cada agente (gasto, orçamento, Uso), o "Seu uso", as notificações de limite, a pausa
      // por orçamento e o que mais o servidor manda em dinheiro a quem tem view_usage. Na URL da requisição (`s`), não
      // no caminho, que o `try` sombreia.
      id: 'uso-sem-usd',
      fonte: 'packages/client/src/api/http.ts (createRequester: return await parseResponse(res))',
      arquivo: /^assets\/notices-[\w-]{8}\.js$/,
      padrao: /(try\{let [\w$]+=[\w$]+\.onUploadProgress,[\s\S]{0,120}?return )(await [\w$]+\([\w$]+&&[\w$]+\?await [\w$]+\([\w$]+,([\w$]+),\{headers:[\s\S]{0,200}?\},[\w$]+\):await [\w$]+\.fetch\(\3,\{method:[\s\S]{0,300}?\.\.\.[\w$]+\.keepalive\?\{keepalive:!0\}:\{\}\}\)\))(\}catch\()/g,
      troca: (_, antes, chamada, url, depois) => `${antes}await (${semUsdNaResposta})(${url},${chamada},${CREDITOS_DA_ORG})${depois}`,
    },
    {
      // Equipe › Governança e uso: quem tem view_usage vê o "Seu uso" do membro, não o uso de cada pessoa em US$.
      id: 'governanca-sem-usd',
      fonte: 'apps/web/src/components/team/TeamUsage.tsx (can(org, "view_usage") ? <PeopleTab /> : <MyUsage />)',
      arquivo: /^assets\/org\._orgId\.team-[\w-]{8}\.js$/,
      padrao: /([\w$]+)\(([\w$]+),`view_usage`\)(\?([\w$]+)\.jsx\([\w$]+,\{\}\):\4\.jsx\([\w$]+,\{\}\))/g,
      troca: (_, can, org, resto) => `${can}(${org},\`view_usage\`)&&!${CREDITOS_DA_ORG}(${org}.id)${resto}`,
    },
    {
      // Página do agente › Configurações: o limite do mês (em US$) não é editável num workspace com créditos. O campo
      // some como para quem não é admin; o gasto fica em % (a resposta chega sem US$).
      id: 'agente-sem-orcamento',
      fonte: 'apps/web/src/pages/AgentPage.tsx (draft: budget = admin && detail ? monthlyBudgetUsd : undefined)',
      arquivo: /^assets\/AgentPage-[\w-]{8}\.js$/,
      padrao: /(budget:[\w$]+&&([\w$]+))(\?\2\.monthlyBudgetUsd\?\?null:void 0)/g,
      troca: (_, antes, _detalhe, depois) => `${antes}&&!${COM_CREDITOS}${depois}`,
    },
    {
      // Página do agente › Desempenho: a medida "custo" (US$ por resposta) sai num workspace com créditos.
      id: 'desempenho-sem-custo',
      fonte: 'apps/web/src/pages/agent/Performance.tsx (QUALITY_MEASURES.filter)',
      arquivo: /^assets\/AgentPage-[\w-]{8}\.js$/,
      padrao: /(\(([\w$]+)=[\w$]+=>![\w$]+\|\|[\w$]+\.now\[[\w$]+\]!=null\|\|[\w$]+\.usual\[[\w$]+\]!=null,[\w$]+\[\d+\]=[\w$]+,[\w$]+\[\d+\]=\2\);let [\w$]+=[\w$]+\.filter\()\2\)/g,
      troca: (_, antes, mostra) => `${antes}e=>${mostra}(e)&&(e!==\`cost\`||!${COM_CREDITOS}))`,
    },
    {
      // Novo agente: a seção "Orçamento" (título e o campo em US$) sai num workspace com créditos; o agente nasce com o
      // limite padrão do workspace.
      id: 'novo-agente-sem-orcamento',
      fonte: 'apps/web/src/pages/NewAgentPage.tsx (newag__sect "budgetTitle" e o card do BudgetField)',
      arquivo: /^assets\/org\._orgId\.agents\.new-[\w-]{8}\.js$/,
      padrao: /(([\w$]+)\.jsx\(`div`,\{className:`newag__sect`,children:\2\.jsxs\(`div`,\{className:`ac-hintline`,children:\[\2\.jsxs\(`h2`,\{children:\[\2\.jsx\([\w$]+,\{name:`wallet`\}\),[\w$]+\(`newAgent\.budgetTitle`\)[\s\S]{0,500}?)(\2\.jsx\([\w$]+,\{as:`div`,className:`newag__card`,children:[\w$]+\?\2\.jsxs\(\2\.Fragment,\{children:\[\2\.jsx\([\w$]+,\{id:`ag-budget`)/g,
      troca: (_, secao, _jsx, cartao) => `${COM_CREDITOS}?null:${secao}${COM_CREDITOS}?null:${cartao}`,
    },
    {
      // Mão direita › Configurações: o limite do mês dela em US$ sai num workspace com créditos.
      id: 'braco-direito-sem-orcamento',
      fonte: 'apps/web/src/components/RightHandSettings.tsx (usesApi && <SettingRow id="rh-budget">)',
      arquivo: /^assets\/RightHandSettings-[\w-]{8}\.js$/,
      padrao: /([\w$]+&&)([\w$]+\.jsx\([\w$]+,\{id:`rh-budget`,title:)/g,
      troca: (_, antes, linha) => `${antes}!${COM_CREDITOS}&&${linha}`,
    },
    {
      // Aprovações da mão direita: o teto em US$ do que ela aprova sozinha sai num workspace com créditos.
      id: 'aprovacoes-sem-teto',
      fonte: 'apps/web/src/components/ApprovalCover.tsx (SettingRow id="rh-budget" className="rh-money")',
      arquivo: /^assets\/ApprovalCover-[\w-]{8}\.js$/,
      padrao: /([\w$]+\.jsxs\([\w$]+,\{id:`rh-budget`,className:`rh-money`,)/g,
      troca: (_, linha) => `${COM_CREDITOS}?null:${linha}`,
    },
    {
      // Jev: a linha "N decisões este mês · US$ x" sai num workspace com créditos.
      id: 'jev-sem-custo',
      fonte: 'apps/web/src/components/ai/Jev.tsx (facts: jev.month com formatUsd(month.costUsd))',
      arquivo: /^assets\/Jev-[\w-]{8}\.js$/,
      padrao: /([\w$]+\.month\.decisions>0&&)([\w$]+\(`jev\.month`)/g,
      troca: (_, antes, linha) => `${antes}!${COM_CREDITOS}&&${linha}`,
    },
    {
      // Rotinas: o custo de cada rotina (US$) sai num workspace com créditos; execuções e tokens ficam.
      id: 'rotinas-sem-custo',
      fonte: 'apps/web/src/pages/RoutinesPage.tsx (usageParts(r.usage, can(org, "view_usage")))',
      arquivo: /^assets\/RoutinesPage-[\w-]{8}\.js$/,
      padrao: /([\w$]+\([\w$]+\.usage,)([\w$]+\([\w$]+,`view_usage`\))\)/g,
      troca: (_, antes, pode) => `${antes}${pode}&&!${COM_CREDITOS})`,
    },
    {
      // O card semanal do Lodi (chega também em tempo real, fora da API): as linhas de orçamento (de US$ x para US$ y) e a
      // de custo por resposta saem num workspace com créditos.
      id: 'semana-sem-usd',
      fonte: 'packages/client/src/lib/team-week.ts (knownRows)',
      arquivo: /^assets\/queries-[\w-]{8}\.js$/,
      padrao: /(\.filter\(([\w$]+)=>[\w$]+\.includes\(\2\?\.kind\)&&\(\2\?\.kind!==`quality`\|\|[\w$]+\.includes\(\2\.measure\)\))\)/g,
      troca: (_, antes, linha) => `${antes}&&!(${COM_CREDITOS}&&(${linha}?.kind===\`budget\`||${linha}?.measure===\`cost\`)))`,
    },
    {
      // A pausa por orçamento numa conversa ("parou em 80%, US$ 8,00"): sem o valor num workspace com créditos.
      id: 'pausa-sem-custo',
      fonte: 'apps/web/src/components/StretchCard.tsx (cost: reason spend && can(org, "view_usage"))',
      arquivo: /^assets\/TalkAsks-[\w-]{8}\.js$/,
      padrao: /(\.reason===`spend`&&[\w$]+\([\w$]+,`view_usage`\))/g,
      troca: (_, antes) => `${antes}&&!${COM_CREDITOS}`,
    },
    {
      // Barra lateral do workspace: o bloco de créditos (saldo e janela de 5 h) entra nos filhos do Fragment da lateral,
      // logo antes da linha da engrenagem (`sidebar__gearline`, desde a v0.1.33 no lugar do rodapé de feedback, que saiu)
      // e só fora do trilho recolhido, como ela. O org é o `a.id` do OrgProvider e o Link é o do router que a própria
      // lateral usa (to `/org/$orgId/...`).
      id: 'creditos-na-lateral',
      fonte: 'apps/web/src/components/Sidebar.tsx (Sidebar: o Fragment main [top, …, gearline, foot])',
      arquivo: /^assets\/Sidebar-[\w-]{8}\.js$/,
      padrao: /(\{org:([\w$]+),me:[\w$]+\}=[\w$]+\(\),([\w$]+)=\2\.id,(?:(?!function )[\s\S])*?([\w$]+)\.jsxs\(([\w$]+),\{to:`\/org\/\$orgId\/(?:(?!function )[\s\S])*?([\w$]+)=!([\w$]+)&&[\w$]+&&\4\.jsxs\(`div`,\{className:`sidebar__gearline`,(?:(?!function )[\s\S])*?[\w$]+=\4\.jsxs\(\4\.Fragment,\{children:\[(?:[\w$]+,)*)\6(,[\w$]+\]\}\))/g,
      troca: (_, antes, _orgObj, org, jsx, link, rodape, trilho, depois) => `${antes}!${trilho}&&${creditosNaLateral(jsx, link, org)},${rodape}${depois}`,
    },
    {
      // O "agentes.chat" dos apps (CLOUD_SERVER): sem ele, nada no web chama app.agentes.chat. Com o .invalid (RFC 6761)
      // o pedido falha no DNS; o único que cai nele, o desktopLatest, deixa de usá-lo (desktop-sem-nuvem).
      id: 'nuvem-servidor',
      fonte: 'packages/client/src/lib/server.ts (CLOUD_SERVER)',
      padrao: /([\w$]+)=`https:\/\/app\.agentes\.chat`(?=[,;])/g,
      troca: (_, variavel) => `${variavel}=\`${NUVEM_INVALIDA}\``,
      ids: { 'url/domínio/endereço': -1 },
    },
    {
      // O rótulo "agentes.chat" do servidor dele na lista de workspaces: sai, e todo servidor mostra o próprio host.
      id: 'nuvem-rotulo',
      fonte: 'apps/web/src/lib/workspaces.ts (serverLabel)',
      padrao: /([\w$]+)===`https:\/\/app\.agentes\.chat`\?`agentes\.chat`:/g,
      troca: () => '',
      ids: { 'url/domínio/endereço': -1 },
    },
    {
      // O desktopLatest pergunta só ao próprio servidor: o fallback do app.agentes.chat vira null. Com a release em
      // DESKTOP_RELEASES_* o "Baixar para …" liga; sem ela, fica o "Em breve" do upstream (devices/parts.tsx).
      id: 'desktop-sem-nuvem',
      fonte: 'packages/client/src/api/http-client.ts (machines.desktopLatest)',
      padrao: /(desktopLatest:async\(([\w$]+),([\w$]+)\)=>await ([\w$]+)\(404,\(\)=>[\w$]+\(`\/api\/desktop\/latest`,\{query:\{target:\2,arch:\3\}\}\)\)\?\?)await \4\(404,\(\)=>[\w$]+\(`\/api\/desktop\/latest`,\{query:\{target:\2,arch:\3\}\}\)\)/g,
      troca: (_, antes) => `${antes}null`,
    },
    {
      // "Baixar o app" do Mac com o runner velho (iPhone sem modo de desenvolvedor) sai: o app ainda não existe. Fica o
      // comando de atualizar o runner logo abaixo.
      id: 'download-mac-runner',
      fonte: 'apps/web/src/components/devices/ConnectPhone.tsx (DOWNLOAD_URL)',
      padrao: /([\w$]+)\.jsx\([\w$]+,\{asChild:!0,size:`sm`,icon:`external`,children:\1\.jsx\(`a`,\{href:`https:\/\/agentes\.chat\/download`,target:`_blank`,rel:`noopener noreferrer`,children:[\w$]+\(`hosting\.get\.download`\)\}\)\}\)/g,
      troca: () => 'null',
      ids: { 'url/domínio/endereço': -1 },
    },
    {
      // Sem lojas de celular: o cartão "Celular" da página de apps some, e com ele o Google Play do app deles.
      id: 'lojas-celular',
      fonte: 'apps/web/src/lib/phone-apps.ts (phoneStores)',
      // Desde a v0.1.33 o phoneStores é um hook (lê o cloud da instância) com a lista numa função inline no memo.
      padrao: /,([\w$]+)=`https:\/\/play\.google\.com\/store\/apps\/details\?id=chat\.agentes\.app`,([\w$]+)=`https:\/\/testflight\.apple\.com\/join\/[\w-]+`;(function [\w$]+\(\)\{[^{}]*?=function\(([\w$]+)\)\{)return\[\.\.\.\4\?\[\{id:`testFlight`,href:\2,mark:`apple`\}\]:\[\],\{id:`googlePlay`,href:\1,mark:`android`\}\]\}/g,
      troca: (_, _play, _testFlight, antes) => `;${antes}return[]}`,
    },
    {
      // "Abrir no celular" abre o app de celular deles por QR code: o diálogo não abre mais, de onde quer que venha
      // (Sua conta, avisos, menu do app de computador). Desde a v0.1.21 ele é "Abrir em outro aparelho", com a aba
      // Computador (um código para digitar no login de outro computador): some junto, até o Ary decidir...
      id: 'abrir-no-celular',
      fonte: 'apps/web/src/components/OpenOnPhone.tsx (OpenOnPhoneDialog)',
      padrao: /function ([\w$]+)\(([\w$]+)\)\{(?=let [\w$]+=[\w$]+\.c\(\d+\),\{open:[\w$]+,onClose:[\w$]+,tab:[\w$]+,onAddPassword:[\w$]+\}=\2,[^;]*;[\s\S]{0,1200}?[\w$]+\(`openOnPhone\.title`\))/g,
      troca: (achado) => `${achado}return null;`,
    },
    {
      // ...a linha dela em Configurações › Sua conta some...
      id: 'abrir-no-celular-conta',
      fonte: 'apps/web/src/components/AccountSettings.tsx (PrefRow account-phone)',
      padrao: /[\w$]+\.jsx\([\w$]+,\{id:`account-phone`,title:[\w$]+,onOpen:[\w$]+\}\)/g,
      troca: () => 'null',
    },
    {
      // ...e o botão dela na linha "Celular" dos avisos também (a linha fica, com o estado).
      id: 'abrir-no-celular-avisos',
      fonte: 'apps/web/src/components/NoticePrefs.tsx (notice-phone)',
      padrao: /[\w$]+\.jsx\([\w$]+,\{size:`sm`,icon:`phone`,"aria-label":[\w$]+\(`shell\.openOnPhone`\),onClick:\(\)=>[\w$]+\(!0\),children:[\w$]+\(`noticePrefs\.phoneOpen`\)\}\)/g,
      troca: () => 'null',
    },
    {
      // O "Como instalar" da página de apps levava a /download, que agora vai para a raiz.
      id: 'apps-como-instalar',
      fonte: 'apps/web/src/components/AppsDownload.tsx (gapps__more)',
      padrao: /[\w$]+\.jsx\(`a`,\{className:`ac-link gapps__more`,href:`\/download`,target:`_blank`,rel:`noopener noreferrer`,children:[\w$]+\(`appsDownload\.howTo`\)\}\)/g,
      troca: () => 'null',
    },
    {
      // /download só oferece o app de computador deles, com o passo a passo: vai para a raiz. O `update` do TanStack
      // junta as opções (Object.assign). O redirect é o do /owner, no mesmo chunk, antes (o /baixar, que levava a
      // /download e de onde ele vinha até a v0.1.29, saiu do upstream na v0.1.31).
      id: 'download-para-raiz',
      fonte: 'apps/web/src/routes/download.tsx (routeTree.gen.ts; o redirect do owner.tsx)',
      padrao: /(\(`\/owner`\)\(\{beforeLoad:async\(\{context:([\w$]+)\}\)=>\{if\(await \2\.queryClient\.ensureQueryData\([\w$]+\(\2\.api\)\)\)throw ([\w$]+)\(\{to:`\/`\}\)\}[\s\S]*?=[\w$]+\.update\(\{id:`\/download`,path:`\/download`,getParentRoute:\(\)=>[\w$]+)\}\)/g,
      troca: (_, antes, _contexto, redirecionar) => `${antes},beforeLoad:()=>{throw ${redirecionar}({to:\`/\`,replace:!0})}})`,
    },
    {
      // A linha "Feito com agentes.chat" embaixo do login (o host registrado com poweredBy, ADR 0194): sai em todo host,
      // e com ela o link para agentes.chat. O memo do React fica igual.
      id: 'sem-feito-com',
      fonte: 'apps/web/src/components/AuthLayout.tsx (auth__powered)',
      arquivo: /^assets\/workspace-[\w-]{8}\.js$/,
      padrao: /[\w$]+\?\.poweredBy&&([\w$]+)\.jsx\(`p`,\{className:`auth__powered`,children:\1\.jsx\(`a`,\{className:`ac-link`,href:`https:\/\/agentes\.chat`,children:[\w$]+\(`auth\.poweredBy`\)\}\)\}\)/g,
      troca: () => 'null',
      ids: { 'url/domínio/endereço': -1 },
    },
    {
      // D1 (Ary, 2026-11-30): Configurações › Sobre avisa quem tem `configure` (o Gestor também) de uma versão nova do
      // servidor, com os comandos `docker compose`, e o navegador pergunta à API do GitHub do upstream a cada 6 h. Quem
      // atualiza o app.bora.bot é a equipe: a consulta devolve "nenhuma", sem pedido ao GitHub; sem ela não há cartão,
      // toast nem "você está na última", e a versão aparece só como número.
      id: 'sem-aviso-de-versao',
      fonte: 'packages/client/src/api/http-client.ts (system.serverRelease -> fetchServerRelease)',
      padrao: /serverRelease:\(\)=>[\w$]+\([\w$]+\.fetch\?\?\(\(([\w$]+),([\w$]+)\)=>fetch\(\1,\2\)\)\)/g,
      troca: () => 'serverRelease:()=>Promise.resolve(null)',
    },
    {
      // Links do app de computador (deep_link.rs): o app Bora.Bot registra só o esquema borabot (desktop/README.md,
      // "Esquema de link"). O link que traz o app para a frente depois do login no navegador...
      id: 'link-app-entrou',
      fonte: 'apps/web/src/lib/desktop.ts (APP_FRONT_LINK)',
      arquivo: /^assets\/desktop-[\w-]{8}\.js$/,
      padrao: /=`agenteschat:\/\/desktop\/signed-in`/g,
      troca: () => '=`borabot://desktop/signed-in`',
    },
    {
      // ...o mesmo, no botão "Abrir o app" da página de login pelo navegador...
      id: 'link-app-entrou-botao',
      fonte: 'apps/web/src/pages/DesktopSignInPage.tsx (OpenAppButton link={APP_FRONT_LINK})',
      arquivo: /^assets\/desktop\.sign-in-[\w-]{8}\.js$/,
      padrao: /\{link:`agenteschat:\/\/desktop\/signed-in`\}/g,
      troca: () => '{link:`borabot://desktop/signed-in`}',
    },
    {
      // ...o link que a página de volta aceita (o servidor manda borabot://desktop/connectors/oauth: SERVIDOR)...
      id: 'link-app-volta',
      fonte: 'apps/web/src/lib/desktop.ts (desktopLinkIn)',
      padrao: /\.startsWith\(`agenteschat:\/\/desktop\/`\)/g,
      troca: () => '.startsWith(`borabot://desktop/`)',
    },
    {
      // ...e o "Abrir o app" do pareamento pelo navegador. O agenteschat://connect do celular fica.
      id: 'link-app-parear',
      fonte: 'packages/client/src/lib/server.ts (pairLink)',
      padrao: /`agenteschat:\/\/pair\?\$\{/g,
      troca: () => '`borabot://pair?${',
    },
    {
      // Item 15 da auditoria de imagens (Ary, 2026-11-30): a foto do time que a pessoa baixa no fim do onboarding
      // (team-photo.ts, canvas) assina com o agente em pixel e "agentes" + ".chat" (literais separados, que a troca de nome
      // não pega). No lugar: o sapo (/favicon.svg) no mesmo quadrado e --nome numa palavra, na fonte e cor da marca deles.
      // A função já é async (espera a foto da pessoa); um sapo que não carrega deixa o quadrado vazio, e a foto sai igual.
      id: 'foto-do-time',
      fonte: 'apps/web/src/pages/onboarding/team-photo.ts (o rodapé: drawAgent cells:16, WORD e TLD)',
      arquivo: /^assets\/onboarding-[\w-]{8}\.js$/,
      padrao: /[\w$]+\(([\w$]+),([\w$]+),(\d+),([\w$]+),\{cells:16\}\),\1\.font=([\w$]+)\(300,([\w$]+),([\w$]+)\.brand\),\1\.fillStyle=([\w$]+);let ([\w$]+)=([\w$]+)\(\1,\3,\4\);\1\.fillText\(([\w$]+),(\d+),\9\);let ([\w$]+)=\1\.measureText\(\11\)\.width;return \1\.font=\5\(600,Math\.round\(\6\*\.62\),\7\.dot\),\1\.fillStyle=[\w$]+,\1\.fillText\([\w$]+,\12\+\13\+2,\9\),/g,
      troca: (_, g, x, y, lado, fonte, tamanho, fontes, cor, base, medir, _nome, nomeX) =>
        `await(async()=>{try{let $sapo=new Image;$sapo.src=\`/favicon.svg\`;await $sapo.decode();${g}.imageSmoothingEnabled=!0,${g}.drawImage($sapo,${x},${y},${lado},${lado}),${g}.imageSmoothingEnabled=!1}catch{}})(),${g}.font=${fonte}(300,${tamanho},${fontes}.brand),${g}.fillStyle=${cor};let ${base}=${medir}(${g},${y},${lado});${g}.fillText(\`${nome}\`,${nomeX},${base});return `,
    },
    {
      // Configurações › Sobre discreta (Ary, 2026-11-30): o cartão vira o título "<nome> <versão>" e um rodapé pequeno com
      // a atribuição do NOTICE §7(b) (o basedOn traduzido, com o link para agentes.chat), "AGPL v3" (LICENSE_URL) e o
      // código-fonte (o SOURCE_URL do servidor); embaixo, o copyright deles e "© 2026 <nome>" ao lado. Nada sai: os
      // mesmos textos e links, menores. A linha de computadores com runner mais novo fica entre os dois. O memo do
      // cartão depende das linhas originais, que dependem da instância, do link do código e do `t`: nada fica velho.
      id: 'sobre-discreto',
      fonte: 'apps/web/src/components/AboutSettings.tsx (AboutSection: o Card about-made; desde a v0.1.31 no chunk AppIconPicker)',
      arquivo: /^assets\/AppIconPicker-[\w-]{8}\.js$/,
      padrao: /(?<antes>let (?<inst>[\w$]+)=[\w$]+\([\w$]+\),(?<src>[\w$]+)=\k<inst>\.data\?\.sourceUrl\?\?`https:\/\/github\.com\/agentes-chat\/agentes-chat`,[\s\S]*?\((?<base>[\w$]+)=(?<jsx>[\w$]+)\.jsx\(`span`,\{children:\k<jsx>\.jsx\([\w$]+,\{i18nKey:`settings\.about\.basedOn`,components:\{site:\k<jsx>\.jsx\((?<out>[\w$]+),\{href:[\w$]+\}\)\}\}\)\}\),[\s\S]*?\k<jsx>\.jsx\((?<cab>[\w$]+),\{id:`about-made`,title:\k<base>,subtitle:\k<jsx>\.jsx\([\w$]+,\{i18nKey:`settings\.about\.license`,components:\{license:\k<jsx>\.jsx\(\k<out>,\{href:(?<lic>[\w$]+)\}\)\}\}\)\}\)[\s\S]*?=(?<tr>[\w$]+)\(`settings\.about\.source`\)[\s\S]*?\k<jsx>\.jsx\([\w$]+,\{id:`about-computers`[\s\S]*?\):(?<pcs>[\w$]+)=[\w$]+\[\d+\],[\s\S]*?\k<jsx>\.jsxs\([\w$]+,\{"aria-labelledby":`about-made`,children:\[)[\w$]+,[\w$]+,[\w$]+\]\}\)/g,
      troca: (...args) => {
        const { antes, inst, src, base, jsx, out, cab, lic, tr, pcs } = args.at(-1);
        const titulo = `${jsx}.jsxs(\`span\`,{className:\`ac-iconline\`,children:[\`${nome}\`,${inst}.data&&${jsx}.jsx(\`span\`,{className:\`ac-num\`,children:${inst}.data.version})]})`;
        const pe = `${jsx}.jsxs(\`p\`,{className:\`ac-card__foot\`,children:[${base},\` · \`,${jsx}.jsx(${out},{href:${lic},children:\`AGPL v3\`}),\` · \`,${jsx}.jsx(${out},{href:${src},children:${tr}(\`settings.about.source\`)}),${jsx}.jsx(\`br\`,{}),${tr}(\`settings.about.copyright\`),\` · © 2026 ${nome}\`]})`;
        return `${antes}${jsx}.jsx(${cab},{id:\`about-made\`,title:${titulo}}),${pcs},${pe}]})`;
      },
    },
    {
      // O rosto do robô do GitHub App (Configurações › Conectores › GitHub, desde a v0.1.24): o botão baixa o
      // /icon-512.png, que a marca já troca pelo sapo, com o nome `agentes-chat-bot.png`. Só o nome do arquivo muda.
      id: 'robo-github-nome',
      fonte: 'apps/web/src/components/Connectors.tsx (githubApp.face: <a href={BOT_LOGO_PATH} download>)',
      padrao: /(\{href:[\w$]+,download:)`agentes-chat-bot\.png`/g,
      troca: (_, antes) => `${antes}\`${nome.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png\``,
    },
  ];
}
// O cartão Bora.bot no lugar do primeiro do "Conectar uma IA" (um item do OptionLinks, com o chevron dele): o sapo, o
// nome e a frase no idioma da página (<html lang>, que o app mantém), e o WhatsApp do Ary numa aba nova. `jsx` é o do
// próprio chunk.
export const NOME_BORA = 'Bora.bot';
// O que a linha "Penso com …" do checklist diz quando o agente pensa com a chave do pacote.
export const PENSO_COM_BORA = { 'pt-BR': 'o Bora.Bot', en: 'Bora.Bot' };
export const WHATSAPP_BORA = `https://wa.me/5593991223444?text=${encodeURIComponent('Quero ativar o Bora.bot no meu workspace')}`;
export const DESCRICAO_BORA = { 'pt-BR': 'Créditos inclusos, sem precisar de conta em outra IA', en: 'Credits included, no account with another AI needed' };
// O sapo é a marca da linha, solta como as dos outros planos nas linhas planas (`flat`, v0.1.19), na altura da chave (20).
const itemBora = (jsx) => `{value:\`bora\`,leading:${jsx}.jsx(\`img\`,{src:\`/favicon.svg\`,alt:\`\`,width:20,height:20,"aria-hidden":\`true\`}),title:\`${NOME_BORA}\`,description:document.documentElement.lang.startsWith(\`pt\`)?\`${DESCRICAO_BORA['pt-BR']}\`:\`${DESCRICAO_BORA.en}\`,onSelect:()=>window.open(\`${WHATSAPP_BORA}\`,\`_blank\`,\`noopener\`)}`;
// Hold de cobrança `ended` (ADR 0079): na Fase 3 é o pacote do mês do workspace que acabou, não uma assinatura que
// terminou. Só pt-BR e en; os outros 12 idiomas ficam com o texto do upstream. Cada `de` é o literal compilado
// inteiro, trocado antes da troca do nome e achado exatamente 1 vez no bundle do idioma (senão o passo falha).
export const TEXTOS_PACOTE = {
  'pt-BR': [
    { chave: 'standing.notification.billing.ended', de: 'ended:`O plano do agentes.chat do workspace terminou`', para: 'ended:`Seu pacote do mês acabou`' },
    { chave: 'standing.billing.ended', de: 'ended:`O plano do agentes.chat deste workspace terminou, e os agentes pararam. As conversas e os arquivos continuam aqui para ler e baixar.`', para: 'ended:`Seu pacote do mês acabou. Fale com a gente para ampliar.`' },
    { chave: 'noAi.kept.wait.ended', de: 'ended:`Respondo aqui quando o workspace assinar o agentes.chat de novo.`', para: 'ended:`Respondo aqui quando o pacote do mês for ampliado ou renovado.`' },
  ],
  en: [
    { chave: 'standing.notification.billing.ended', de: "ended:`The workspace's agentes.chat plan ended`", para: 'ended:`Your plan for this month has run out`' },
    { chave: 'standing.billing.ended', de: "ended:`This workspace's agentes.chat plan ended, and its agents stopped. Its conversations and files are still here to read and download.`", para: 'ended:`Your plan for this month has run out. Talk to us to extend it.`' },
    { chave: 'noAi.kept.wait.ended', de: "ended:`I'll answer here once the workspace subscribes to agentes.chat again.`", para: "ended:`I'll answer here once this month's plan is extended or renewed.`" },
  ],
};
// "Conectar uma IA" e o provedor de chave: o botão recolhido "Outro plano" (arrival.connect.others) vira "Avançado", e
// o nome "OpenRouter" vira Bora.bot nos textos de chave, seletor de modelo e erros. Ficam com "OpenRouter" os
// textos do Jev (jev.*; desde a v0.1.20 também o botão viaOpenRouter do cadastro), que mandam a pessoa criar a chave e
// pôr crédito no próprio openrouter.ai. Só pt-BR e en,
// cada `de` exatamente 1 vez no bundle do idioma, como em TEXTOS_PACOTE. Desde a v0.1.14 o "Adicionar conta" das
// Configurações (accounts.add.others) tem o mesmo "Outro plano" e fica com ele: o `de` do arrival.connect.others
// leva a chave vizinha (free), igual, para achar só o do "Conectar uma IA".
export const TEXTOS_CONECTAR = {
  'pt-BR': [
    { chave: 'arrival.connect.others', de: 'others:`Outro plano`,free:`Começar grátis`', para: 'others:`Avançado`,free:`Começar grátis`' },
    { chave: 'onboarding.keyInvalid.openrouter', de: 'openrouter:`As chaves da OpenRouter começam com sk-or-v1-. Confira e cole de novo.`', para: 'openrouter:`As chaves do Bora.bot começam com sk-or-v1-. Confira e cole de novo.`' },
    { chave: 'connectAi.key.makers', de: 'makers:`Claude, OpenAI, Gemini, OpenRouter e outros`', para: 'makers:`Claude, OpenAI, Gemini, Bora.bot e outros`' },
    { chave: 'agentPage.activity.errors.model_unlisted', de: 'model_unlisted:`A OpenRouter não oferece mais {{model}}. Escolha outro modelo nas configurações do agente.`', para: 'model_unlisted:`O Bora.bot não oferece mais {{model}}. Escolha outro modelo nas configurações do agente.`' },
    { chave: 'routines.code.model_unlisted', de: 'model_unlisted:`A OpenRouter não oferece mais o modelo`', para: 'model_unlisted:`O Bora.bot não oferece mais o modelo`' },
    { chave: 'errors.images.noModel', de: 'noModel:`Para gerar imagens, adicione uma chave da OpenAI, do Gemini ou do OpenRouter nas configurações.`', para: 'noModel:`Para gerar imagens, adicione uma chave da OpenAI, do Gemini ou do Bora.bot nas configurações.`' },
    { chave: 'receipts.why.model_unlisted', de: 'model_unlisted:`a OpenRouter não oferece mais {{model}}`', para: 'model_unlisted:`o Bora.bot não oferece mais {{model}}`' },
  ],
  en: [
    { chave: 'arrival.connect.others', de: 'others:`Another plan`,free:`Start free`', para: 'others:`Advanced`,free:`Start free`' },
    { chave: 'onboarding.keyInvalid.openrouter', de: 'openrouter:`OpenRouter keys start with sk-or-v1-. Check it and paste it again.`', para: 'openrouter:`Bora.bot keys start with sk-or-v1-. Check it and paste it again.`' },
    { chave: 'connectAi.key.makers', de: 'makers:`Claude, OpenAI, Gemini, OpenRouter and others`', para: 'makers:`Claude, OpenAI, Gemini, Bora.bot and others`' },
    { chave: 'agentPage.activity.errors.model_unlisted', de: "model_unlisted:`OpenRouter no longer offers {{model}}. Pick another model in the agent's settings.`", para: "model_unlisted:`Bora.bot no longer offers {{model}}. Pick another model in the agent's settings.`" },
    { chave: 'routines.code.model_unlisted', de: 'model_unlisted:`OpenRouter no longer offers the model`', para: 'model_unlisted:`Bora.bot no longer offers the model`' },
    { chave: 'errors.images.noModel', de: 'noModel:`To make images, add an OpenAI, Gemini or OpenRouter key in the workspace settings.`', para: 'noModel:`To make images, add an OpenAI, Gemini or Bora.bot key in the workspace settings.`' },
    { chave: 'receipts.why.model_unlisted', de: 'model_unlisted:`OpenRouter no longer offers {{model}}`', para: 'model_unlisted:`Bora.bot no longer offers {{model}}`' },
  ],
};
// Fundo da conversa (Sua conta › Fundo): o tema esconde a família Céu, então a nota sobre o "primeiro" passa a falar do
// primeiro dos Desenhos, que também segue a cor da conversa (o `auto` de packages/client/src/lib/wallpaper.ts). Só pt-BR
// e en, cada `de` exatamente 1 vez no bundle do idioma, como em TEXTOS_PACOTE.
export const TEXTOS_FUNDO = {
  'pt-BR': [
    { chave: 'settings.account.chat.wallpaper.skyAutoHelp', de: 'skyAutoHelp:`O primeiro usa o céu da conversa, o do agente numa DM e o do workspace nos canais.`', para: 'skyAutoHelp:`O primeiro dos Desenhos acompanha a conversa: a cor do agente numa DM e a do workspace nos canais.`' },
    { chave: 'settings.account.chat.wallpaper.skyAutoHelpDms', de: 'skyAutoHelpDms:`O primeiro é o céu da cor do agente.`', para: 'skyAutoHelpDms:`O primeiro dos Desenhos tem a cor do agente.`' },
    { chave: 'settings.account.chat.wallpaper.skyAutoHelpChannels', de: 'skyAutoHelpChannels:`O primeiro é o céu do workspace.`', para: 'skyAutoHelpChannels:`O primeiro dos Desenhos tem a cor do workspace.`' },
  ],
  en: [
    { chave: 'settings.account.chat.wallpaper.skyAutoHelp', de: "skyAutoHelp:`The first takes the conversation's sky, the agent's in a DM and the workspace's in channels.`", para: "skyAutoHelp:`The first drawing follows the conversation: the agent's color in a DM, the workspace's in channels.`" },
    { chave: 'settings.account.chat.wallpaper.skyAutoHelpDms', de: "skyAutoHelpDms:`The first one is a sky of the agent's color.`", para: "skyAutoHelpDms:`The first drawing is in the agent's color.`" },
    { chave: 'settings.account.chat.wallpaper.skyAutoHelpChannels', de: "skyAutoHelpChannels:`The first one is the workspace's sky.`", para: "skyAutoHelpChannels:`The first drawing is in the workspace's color.`" },
  ],
};
// Página de apps (Configurações › Apps): o título com o nome Bora.Bot; o texto do computador é o do upstream. Só pt-BR e
// en, cada `de` exatamente 1 vez no bundle do idioma, como em TEXTOS_PACOTE; o `de` é o literal do upstream, trocado
// depois da troca do nome.
export const NUVEM_INVALIDA = 'https://cloud.invalid';
export const TEXTOS_APPS = {
  'pt-BR': [
    { chave: 'settings.section.download', de: 'download:`Apps do agentes.chat`', para: 'download:`Apps do Bora.Bot`' },
  ],
  en: [
    { chave: 'settings.section.download', de: 'download:`agentes.chat apps`', para: 'download:`Bora.Bot apps`' },
  ],
};
// Google Tasks, o preset que SERVIDOR acrescenta: as linhas do que o conector faz (connectors.can) e a descrição em pt-BR
// e en, e o nome "Google Tarefas" em pt-BR (connectors.names), ao lado das do Google Calendar e do último nome. Cada `de`
// exatamente 1 vez no bundle do idioma, como em TEXTOS_PACOTE; o `para` é o `de` com a chave nova depois. Desde a v0.1.31
// as descrições do upstream não repetem o nome do serviço (o cartão já o mostra), e a do Google Tasks segue.
const acrescentar = (chave, de, novo) => ({ chave, de, para: `${de},${novo}` });
export const TEXTOS_TAREFAS = {
  'pt-BR': [
    acrescentar(
      'connectors.can.google_tasks',
      'google_calendar:{1:`Ver agendas, eventos e horários livres`,ask:`Criar ou mudar eventos sempre pede sua aprovação`}',
      'google_tasks:{1:`Ver listas e tarefas`,2:`Criar, concluir e organizar tarefas e listas`,ask:`Apagar tarefas ou listas sempre pede sua aprovação`}',
    ),
    acrescentar(
      'connectors.descriptions.google_tasks',
      'google_calendar:`Eventos, agendas e horários livres.`',
      'google_tasks:`Listas e tarefas: ver, criar, concluir e organizar.`',
    ),
    acrescentar('connectors.names.google_tasks', 'datadog_ap2:`Datadog (AP2)`', 'google_tasks:`Google Tarefas`'),
  ],
  en: [
    acrescentar(
      'connectors.can.google_tasks',
      'google_calendar:{1:`See calendars, events and free time`,ask:`Creating or changing events always asks for your approval`}',
      'google_tasks:{1:`See lists and tasks`,2:`Create, complete and organize tasks and lists`,ask:`Deleting tasks or lists always asks for your approval`}',
    ),
    acrescentar(
      'connectors.descriptions.google_tasks',
      'google_calendar:`Events, schedules and free time.`',
      'google_tasks:`Lists and tasks: see, create, complete and organize.`',
    ),
  ],
};
// O preset do Google Tasks, igual aos do Google Drive e do Calendar (ADR 0107 do upstream): pelo login do próprio
// Composio (managed), na versão fixa do pacote, só ações explícitas. Fora: GOOGLETASKS_BATCH_EXECUTE (qualquer
// operação, apagar inclusive, sem passar pelo `ask`), as duas depreciadas (BULK_INSERT_TASKS e UPDATE_TASK) e as
// trocas inteiras (UPDATE_TASK_FULL e UPDATE_TASK_LIST), que os PATCH cobrem sem apagar o que não vier.
export const PRESET_TAREFAS = `  {
    id: "google-tasks",
    category: "product",
    label: "Google Tasks",
    description: "Google Tasks lists and tasks: see, create, complete and organize.",
    icon: "google-tasks",
    serverUrl: composioToolkitUrl("googletasks"),
    composio: {
      toolkit: "googletasks",
      version: "20261116_00",
      auth: "managed",
      actions: [
        "GOOGLETASKS_LIST_TASK_LISTS",
        "GOOGLETASKS_GET_TASK_LIST",
        "GOOGLETASKS_LIST_TASKS",
        "GOOGLETASKS_LIST_ALL_TASKS",
        "GOOGLETASKS_GET_TASK",
        "GOOGLETASKS_INSERT_TASK",
        "GOOGLETASKS_PATCH_TASK",
        "GOOGLETASKS_MOVE_TASK",
        "GOOGLETASKS_CREATE_TASK_LIST",
        "GOOGLETASKS_PATCH_TASK_LIST",
        "GOOGLETASKS_DELETE_TASK",
        "GOOGLETASKS_DELETE_TASK_LIST",
        "GOOGLETASKS_CLEAR_TASKS",
      ],
      ask: ["GOOGLETASKS_DELETE_TASK", "GOOGLETASKS_DELETE_TASK_LIST", "GOOGLETASKS_CLEAR_TASKS"],
    },
  },
`;
// Arquivos do servidor: cópia inteira do original da imagem pinada com a troca `de` -> `para` (exatamente
// 1 vez), montada só leitura por cima do original. `sha256` é o do original na imagem pinada (v0.1.31); nos quatro
// primeiros a linha trocada é a mesma da v0.1.20, só o resto do arquivo mudou:
// - email.ts: o emailLocale é o mesmo desde a v0.1.8; na v0.1.28 o arquivo ganhou o e-mail `github_linked` e o nome da
//   conta de IA pelo `accountDisplayName`; na v0.1.29 só os agentes ao lado do celular nos e-mails (Atlas e Lia); na
//   v0.1.31 os e-mails novos (código de entrada, telas compartilhadas, disco cheio) e o `plan_lent` saiu;
// - team-templates.ts: sai quando uma versão do upstream trouxer o PR agentes-chat/agentes-chat#1801 (o oi dos membros
//   dos modelos pessoais pela chave newAgent.hello.<id>); a v0.1.31 ainda não traz, igual à v0.1.28 (mesmo sha256);
// - connectors/presets.ts e listing.ts: o conector Google Tasks (a v0.1.28 acrescentou PlanetScale e Meta Ads pelo
//   Composio; a v0.1.31, ElevenLabs e os de `returnsToComputer`, e CONNECTOR_BRANDS ganhou 29 marcas; o Google Calendar
//   continua logo antes do Slack, e o ComposioWay é o mesmo);
// - connectors/oauth-return.ts: na v0.1.31 a volta pelo app de computador em 127.0.0.1 (RELAY_*), a do chat de fora
//   (`view:`) e o `iss`; o DESKTOP_OAUTH_REDIRECT é o mesmo. O APP_MAIL_REDIRECT novo (agenteschat://first-run/return,
//   a caixa de e-mail ligada no primeiro uso do celular) fica com o esquema deles: SERVIDOR faz uma troca por arquivo;
// - plugins/installs.ts (v0.1.31): o X_APP_RETURN, a volta do login do X num plugin aberto pelo celular, para o app
//   de iPhone Bora.Bot, que registra só o esquema borabot (mobile/README.md).
export const SERVIDOR = [
  {
    caminho: 'packages/engine/src/email.ts',
    sha256: '25d6eb2cdd3e36a55a87344aa133aee16a59c6636617b359889d1ed021c77340',
    de: '(typeof value === "string" ? appLocale([value], true) : null) ?? "en";',
    para: '(typeof value === "string" ? appLocale([value], true) : null) ?? "pt-BR";',
    porque: 'emailLocale: e-mail de quem não tem idioma salvo sai em pt-BR, não em inglês',
  },
  {
    caminho: 'packages/engine/src/team-templates.ts',
    sha256: 'f501b5903011b70425f06307ee1dcb736d343636b63c7d857587261ce221d124',
    de: '? serverText(locale, `teamTemplates.agents.${member}.hello`, { first: firstName(person?.name ?? "") })',
    para: '? serverText(locale, CHANNEL_MEMBERS.includes(member) ? `teamTemplates.agents.${member}.hello` : `newAgent.hello.${member}`, { first: firstName(person?.name ?? "") })',
    porque: 'oi do time pessoal saía como chave crua (teamTemplates.agents.<id>.hello); tirar quando sair versão do upstream com o PR 1801',
  },
  {
    caminho: 'packages/engine/src/connectors/presets.ts',
    sha256: '43d2b67b58f6da8cd99329ee70b5e329eb1975260f92971e3b6bbd453f68e06c',
    de: '  },\n  {\n    id: "slack",',
    para: `  },\n${PRESET_TAREFAS}  {\n    id: "slack",`,
    porque: 'MCP_PRESETS: o Google Tasks pelo Composio, logo depois do Google Calendar',
  },
  {
    caminho: 'packages/engine/src/connectors/listing.ts',
    sha256: 'd457df298c5f35e3a45ffbccef489bf7bcbe38a96332dd9b1a45ee2896cd3187',
    de: '  "google-calendar": { file: "googlecalendar", color: "#4285F4" },\n',
    para: '  "google-calendar": { file: "googlecalendar", color: "#4285F4" },\n  "google-tasks": { file: "googletasks", color: "#2684FC" },\n',
    porque: 'CONNECTOR_BRANDS: o ícone do Google Tasks (marca/conectores/googletasks.svg) na cor da marca',
  },
  {
    caminho: 'packages/engine/src/connectors/oauth-return.ts',
    sha256: '171efa16245c177adc5e062edc47268e840fac0c0e52e46e76c724da1f8987f7',
    de: 'export const DESKTOP_OAUTH_REDIRECT = "agenteschat://desktop/connectors/oauth";',
    para: 'export const DESKTOP_OAUTH_REDIRECT = "borabot://desktop/connectors/oauth";',
    porque: 'volta do conector para o app de computador Bora.Bot, que registra só o esquema borabot',
  },
  {
    caminho: 'packages/engine/src/plugins/installs.ts',
    sha256: '5e268a6e0952ff32e6e595503bb865bc1b7e4d0991cc8e72c8e82b3c34a105c0',
    de: 'export const X_APP_RETURN = "agenteschat://connectors/plugin-return";',
    para: 'export const X_APP_RETURN = "borabot://connectors/plugin-return";',
    porque: 'volta do login do X num plugin para o app de iPhone Bora.Bot, que registra só o esquema borabot',
  },
];
// O manifesto do PWA (apps/web/public/manifest.webmanifest, ADR 0249): o que vale para quem instala o app. O verde é o
// da barra lateral do tema (o do sapo); o fundo da tela de abertura é o preto dos ícones (marca/gerar-icones.sh).
export const MANIFESTO = {
  description: 'Seu time e seus agentes, na mesma conversa.',
  theme_color: '#1d6338',
  background_color: '#000000',
};

// Troca, no texto do manifesto, o valor de cada campo (exatamente 1 vez cada); o resto, ícones inclusive, fica igual.
export function marcarManifesto(texto, nome) {
  const falhas = [];
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    return { texto, falhas: ['não é JSON'], icones: [] };
  }
  let novo = texto;
  for (const [campo, valor] of Object.entries({ name: nome, short_name: nome, ...MANIFESTO })) {
    const padrao = new RegExp(`("${campo}"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"`, 'g');
    const achados = contar(novo, padrao);
    if (achados !== 1) falhas.push(`"${campo}" achado ${achados} vezes (esperado 1)`);
    else novo = novo.replace(padrao, (_, antes) => `${antes}${JSON.stringify(valor)}`);
  }
  const icones = Array.isArray(dados.icons) ? dados.icons.map((icone) => String(icone?.src ?? '')) : [];
  if (!icones.length) falhas.push('sem ícones');
  return { texto: novo, falhas, icones };
}

export function validarNome(nome) {
  if (typeof nome !== 'string' || !/^[\p{L}\p{N}][\p{L}\p{N} .-]{0,39}$/u.test(nome)) {
    throw new Error(`--nome inválido ${JSON.stringify(nome)}: até 40 letras, dígitos, espaço, ponto ou hífen`);
  }
  if (nome.includes(NOME_UPSTREAM)) throw new Error(`--nome não pode conter "${NOME_UPSTREAM}"`);
  return nome;
}

export function validarUrl(url) {
  if (typeof url !== 'string' || !/^https?:\/\/[A-Za-z0-9.-]+(?::\d+)?\/?$/.test(url)) {
    throw new Error(`--url inválida ${JSON.stringify(url)}: esperado https://host[:porta], sem caminho`);
  }
  return url.replace(/\/$/, '');
}

export function validarCor(cor) {
  if (cor === undefined) return undefined;
  if (!/^#[0-9a-f]{6}$/i.test(cor)) throw new Error(`--cor inválida ${JSON.stringify(cor)}: esperado #rrggbb`);
  return cor.toLowerCase();
}

// Mistura `cor` com branco: fração da cor que fica (1 = a própria cor).
function clarear(cor, fracao) {
  const canal = (i) => Math.round(255 - (255 - Number.parseInt(cor.slice(i, i + 2), 16)) * fracao);
  return `#${[1, 3, 5].map((i) => canal(i).toString(16).padStart(2, '0')).join('')}`;
}

// A família do --agent do tema claro, na proporção da do upstream (#0063d1 -> #3d8bff, #e3eefd).
export function familiaCor(cor) {
  return { agent: cor, agent2: clarear(cor, 0.76), soft: clarear(cor, 0.11) };
}

function contar(texto, padrao) {
  return texto.match(padrao)?.length ?? 0;
}

export function contarIdentificadores(texto) {
  return Object.fromEntries(Object.entries(IDENTIFICADORES).map(([nome, padrao]) => [nome, contar(texto, padrao)]));
}

// Trechos [início, fim) dos valores das chaves protegidas: do caractere depois da aspa até a aspa que fecha.
export function trechosProtegidos(texto) {
  const trechos = [];
  for (const achado of texto.matchAll(CHAVE_PROTEGIDA)) {
    const aspa = achado[2];
    const inicio = achado.index + achado[0].length;
    let i = inicio;
    while (i < texto.length && texto[i] !== aspa) i += texto[i] === '\\' ? 2 : 1;
    trechos.push([inicio, i, achado[1]]);
  }
  return trechos;
}

// Por que a ocorrência em `indice` fica; undefined = é texto e troca.
function motivoMantida(texto, indice, trechos) {
  const antes = texto[indice - 1] ?? '';
  const depois = texto.slice(indice + NOME_UPSTREAM.length, indice + NOME_UPSTREAM.length + 8);
  if (ANTES_IDENTIFICADOR.test(antes) || DEPOIS_IDENTIFICADOR.test(depois)) return 'identificador';
  const trecho = trechos.find(([inicio, fim]) => indice >= inicio && indice < fim);
  if (trecho) return MOTIVO_CHAVE[trecho[2]];
  if (DEPOIS_CLOUD.test(depois)) return 'cloud';
  return undefined;
}

// Troca o nome visível; protegerChaves liga a proteção das chaves de MOTIVO_CHAVE (bundles de idioma).
export function trocarNome(texto, nome, { protegerChaves = true } = {}) {
  const trechos = protegerChaves ? trechosProtegidos(texto) : [];
  const mantidas = { identificador: 0, 'atribuição': 0, 'outro app': 0, cloud: 0 };
  let trocas = 0;
  const saida = texto.replace(NOME, (achado, indice) => {
    const motivo = motivoMantida(texto, indice, trechos);
    if (motivo) {
      mantidas[motivo]++;
      return achado;
    }
    trocas++;
    return nome;
  });
  return { texto: saida, trocas, mantidas };
}

// Quantas ocorrências do nome há dentro dos valores protegidos, por chave.
export function contarAtribuicao(texto) {
  const contagem = Object.fromEntries(Object.keys(MOTIVO_CHAVE).map((chave) => [chave, 0]));
  for (const [inicio, fim, chave] of trechosProtegidos(texto)) contagem[chave] += contar(texto.slice(inicio, fim), NOME);
  return contagem;
}

// O script de idioma, minúsculo, antes de qualquer leitura do idioma no <head>.
export function scriptIdioma(idioma = IDIOMA_PADRAO) {
  return `<script ${MARCA_IDIOMA}>(function(){try{if(/(?:^|;\\s*)agentes_locale=/.test(document.cookie))return;try{if(localStorage.getItem("agentes.locale"))return}catch(e){}document.cookie="agentes_locale=${idioma}; Path=/; Max-Age=31536000; SameSite=Lax"}catch(e){}})();</script>`;
}

export function injetarIdioma(html) {
  if (html.includes(MARCA_IDIOMA)) return { html, estado: 'já presente' };
  const head = HEAD.exec(html);
  if (!head) return { html, estado: 'sem <head>' };
  const fim = head.index + head[0].length;
  return { html: `${html.slice(0, fim)}\n    ${scriptIdioma()}${html.slice(fim)}`, estado: 'injetado' };
}

// Troca o atributo content da única <meta> com esse property/name; achados = quantas havia.
function trocarMeta(html, chave, valor) {
  const padrao = new RegExp(`(<meta\\s+(?:property|name)="${chave.replace(/[.:]/g, '\\$&')}"\\s+content=")[^"]*(")`, 'g');
  const achados = contar(html, padrao);
  return { html: achados === 1 ? html.replace(padrao, (_, a, b) => `${a}${valor}${b}`) : html, achados };
}

// O PNG de `lado` px dentro de um .ico (PNG embutido, como o favicon.ico gerado).
export function pngDoIco(ico, lado) {
  const quantos = ico.readUInt16LE(4);
  for (let i = 0; i < quantos; i++) {
    const entrada = 6 + 16 * i;
    if ((ico[entrada] || 256) !== lado) continue;
    const tamanho = ico.readUInt32LE(entrada + 8);
    const inicio = ico.readUInt32LE(entrada + 12);
    return ico.subarray(inicio, inicio + tamanho);
  }
  return undefined;
}

async function listar(raiz, sub = '') {
  const itens = await readdir(join(raiz, sub), { withFileTypes: true });
  const arquivos = [];
  for (const item of itens.sort((a, b) => a.name.localeCompare(b.name))) {
    const caminho = sub ? join(sub, item.name) : item.name;
    if (item.isDirectory()) arquivos.push(...(await listar(raiz, caminho)));
    else if (item.isFile()) arquivos.push(caminho);
  }
  return arquivos;
}

function decodificar(bytes) {
  const texto = bytes.toString('utf8');
  return Buffer.from(texto, 'utf8').equals(bytes) ? texto : undefined;
}

function paraPosix(caminho) {
  return caminho.split(sep).join('/');
}

// Os bundles de idioma: assets/<código>-<hash de 8>.js com as chaves do about.
function bundlesDeIdioma(arquivos) {
  const achados = Object.fromEntries(IDIOMAS.map((codigo) => [codigo, []]));
  for (const arquivo of arquivos) {
    const nome = /^assets\/([A-Za-z-]+)-[A-Za-z0-9_-]{8}\.js$/.exec(paraPosix(arquivo));
    if (nome && achados[nome[1]]) achados[nome[1]].push(arquivo);
  }
  return achados;
}

export async function marcar({ origem, destino, nome, url, cor, dryRun = false, servidor = SERVIDOR, tema = true, rostos = true, trilho = true, mods = true }) {
  validarNome(nome);
  url = validarUrl(url);
  cor = validarCor(cor);
  const web = resolve(origem, WEB);
  const email = resolve(origem, EMAIL);
  const relatorio = {
    nome, url, cor, origem: resolve(origem), destino: destino && resolve(destino), dryRun,
    arquivos: [], icones: [], idioma: [], cores: [], trechos: [], pacote: [], conectar: [], fundo: [], tarefas: [], apps: [], comprimidos: [], servidor: [], montagens: [], conectores: [], falhas: [], totais: {}, tema: null, rostos: null, trilho: null, mods: null, renomeados: {}, mapas: null,
  };
  const falhar = (mensagem) => relatorio.falhas.push(mensagem);
  if (!dryRun && !destino) throw new Error('falta --destino (ou use --dry-run)');
  if (destino) {
    const alvo = resolve(destino);
    for (const fonte of [web, email]) {
      if (alvo === fonte || alvo.startsWith(fonte + sep) || fonte.startsWith(alvo + sep)) {
        throw new Error(`--destino ${alvo} se sobrepõe à origem ${fonte}`);
      }
    }
  }
  const arquivosWeb = await listar(web).catch((erro) => { throw new Error(`${web}: ${erro.code ?? erro.message} (é a raiz /app da imagem?)`); });
  const arquivosEmail = await listar(email).catch((erro) => { throw new Error(`${email}: ${erro.code ?? erro.message}`); });
  for (const obrigatorio of ['index.html', 'unavailable.html', 'manifest.webmanifest']) {
    if (!arquivosWeb.includes(obrigatorio)) falhar(`web: sem ${obrigatorio}`);
  }
  if (!arquivosEmail.includes('layout.ts')) falhar('email: sem layout.ts');

  const saidaWeb = new Map();
  const saidaEmail = new Map();
  const registrar = (area, arquivo, antes, resultado, extra = {}) => {
    if (!antes && !resultado.trocas && !Object.keys(extra).length) return;
    relatorio.arquivos.push({ area, arquivo: paraPosix(arquivo), antes, trocas: resultado.trocas, mantidas: resultado.mantidas, ...extra });
  };
  // `ajuste`: o quanto um identificador muda de propósito (trechos com `ids`).
  const conferirIds = (area, arquivo, antes, depois, ajuste = {}) => {
    const a = contarIdentificadores(antes);
    const d = contarIdentificadores(depois);
    for (const chave of Object.keys(a)) if (a[chave] + (ajuste[chave] ?? 0) !== d[chave]) falhar(`${area}/${arquivo}: ${chave} ${a[chave]} -> ${d[chave]}`);
    const sobrando = contar(depois, NOME);
    return sobrando;
  };

  // 1. Bundles de idioma.
  const idiomas = bundlesDeIdioma(arquivosWeb);
  const bundles = new Map();
  for (const [codigo, lista] of Object.entries(idiomas)) {
    if (lista.length !== 1) {
      falhar(`web: ${lista.length} bundles do idioma ${codigo} (esperado 1: assets/${codigo}-<hash>.js)`);
      continue;
    }
    bundles.set(lista[0], codigo);
  }

  // Ícones: cada arquivo de marca/icones/ no mesmo caminho do dist.
  const icones = new Map();
  const listaIcones = await listar(PASTA_ICONES).catch(() => []);
  if (!listaIcones.length) falhar(`${PASTA_ICONES}: sem ícones (rode marca/gerar-icones.sh)`);
  for (const arquivo of listaIcones) {
    if (!arquivosWeb.includes(arquivo)) falhar(`ícone ${paraPosix(arquivo)}: não existe no dist (o upstream renomeou?)`);
    else icones.set(arquivo, await readFile(join(PASTA_ICONES, arquivo)));
  }
  const imagensRunner = new Map();
  for (const [variavel, arquivo] of RUNNER_IMAGENS) {
    const png = await readFile(join(PASTA_RUNNER, arquivo)).catch(() => undefined);
    if (!png) falhar(`${PASTA_RUNNER}${arquivo}: falta (rode marca/gerar-icones.sh)`);
    else imagensRunner.set(variavel, png);
  }
  if (!arquivosWeb.includes(join(...RUNNER.split('/')))) falhar(`web: sem ${RUNNER}`);
  const familia = cor ? familiaCor(cor) : undefined;
  let produtoAba = 0;
  const trechos = [...trechosFront(nome), ...(tema ? TRECHOS_TEMA : []), ...(rostos ? TRECHOS_ROSTOS : [])].map((trecho) => ({ ...trecho, achados: 0, arquivos: [] }));
  // Tema (marca/tema.mjs): o CSS novo, o <link> no index.html e as âncoras conferidas em cada arquivo do dist.
  const folha = tema ? await lerTema() : undefined;
  const pendentes = folha && pendentesTema(folha.css);
  if (folha) relatorio.tema = { arquivo: folha.arquivo, ancoras: pendentes.total, link: undefined };
  // Rostos (marca/rostos.mjs): o CSS novo, o <link> depois do do tema e as imagens.
  const rostosNovos = rostos ? await lerRostos() : undefined;
  if (rostosNovos) {
    relatorio.rostos = { arquivo: rostosNovos.arquivo, imagens: rostosNovos.imagens.size, link: undefined };
    for (const falta of rostosNovos.faltas) falhar(`rostos: sem marca/rostos/${falta}`);
  }
  // Trilho (marca/trilho.mjs): o script e a folha novos, ligados depois dos rostos, e as âncoras conferidas no dist.
  const trilhoNovo = trilho ? await lerTrilho() : undefined;
  const pendentesDoTrilho = trilhoNovo && pendentesTrilho(trilhoNovo.folha.css);
  if (trilhoNovo) {
    const ancoras = Object.values(pendentesDoTrilho).reduce((total, conjunto) => total + conjunto.size, 0);
    relatorio.trilho = { script: trilhoNovo.script.arquivo, folha: trilhoNovo.folha.arquivo, ancoras, link: undefined };
  }
  // Mods (marca/mods.mjs): o carregador com o manifesto, os arquivos de cada mod e as âncoras de cada um no dist.
  const modsNovos = mods ? await lerMods() : undefined;
  const pendentesDosMods = modsNovos && pendentesMods(modsNovos.mods);
  if (modsNovos) {
    for (const falta of modsNovos.faltas) falhar(`mods: ${falta}`);
    const ancoras = [...pendentesDosMods.values()].reduce((total, p) => total + Object.values(p).reduce((soma, conjunto) => soma + conjunto.size, 0), 0);
    relatorio.mods = { carregador: modsNovos.carregador.arquivo, nomes: modsNovos.mods.map((mod) => mod.nome), ancoras, link: undefined };
  }

  for (const arquivo of arquivosWeb) {
    const bytes = await readFile(join(web, arquivo));
    const icone = icones.get(arquivo);
    if (icone) {
      relatorio.icones.push({ arquivo: paraPosix(arquivo), trocado: !icone.equals(bytes) });
      saidaWeb.set(arquivo, { bytes: icone, alterado: !icone.equals(bytes) });
      continue;
    }
    const posix = paraPosix(arquivo);
    const texto = /\.(?:js|html|css|webmanifest)$/.test(posix) ? decodificar(bytes) : undefined;
    if (posix === RUNNER) {
      const runner = marcarRunner(decodificar(bytes), nome, imagensRunner);
      for (const falha of runner.falhas) falhar(`web/${RUNNER}: ${falha}`);
      relatorio.runner = { sha256: createHash('sha256').update(runner.texto).digest('hex') };
      saidaWeb.set(arquivo, { bytes: Buffer.from(runner.texto, 'utf8'), alterado: true });
      continue;
    }
    if (texto === undefined) {
      saidaWeb.set(arquivo, { bytes, alterado: false });
      continue;
    }
    if (pendentes && /\.(?:js|css)$/.test(posix)) riscarAncoras(pendentes, texto, posix.endsWith('.css'));
    if (pendentesDoTrilho && /\.(?:js|css)$/.test(posix)) riscarTrilho(pendentesDoTrilho, texto, posix.endsWith('.css'));
    if (pendentesDosMods && /\.(?:js|css)$/.test(posix)) riscarMods(pendentesDosMods, texto, posix.endsWith('.css'));
    let novo = texto;
    const codigo = bundles.get(arquivo);
    if (codigo) {
      const atribuicaoAntes = contarAtribuicao(texto);
      if (!atribuicaoAntes.basedOn) falhar(`web/${posix}: sem about.basedOn com "${NOME_UPSTREAM}" (é mesmo o bundle de ${codigo}?)`);
      let base = texto;
      for (const [grupo, tabela] of [['pacote', TEXTOS_PACOTE], ['conectar', TEXTOS_CONECTAR], ['fundo', TEXTOS_FUNDO], ['tarefas', TEXTOS_TAREFAS]]) {
        for (const item of tabela[codigo] ?? []) {
          const achados = texto.split(item.de).length - 1;
          relatorio[grupo].push({ idioma: codigo, chave: item.chave, achados });
          if (achados !== 1) falhar(`web/${posix}: ${item.chave} achado ${achados} vezes (esperado 1; o texto do upstream mudou?)`);
          else base = base.replace(item.de, () => item.para);
        }
      }
      const resultado = trocarNome(base, nome);
      novo = resultado.texto;
      const atribuicaoDepois = contarAtribuicao(novo);
      for (const chave of Object.keys(atribuicaoAntes)) {
        if (atribuicaoAntes[chave] !== atribuicaoDepois[chave]) falhar(`web/${posix}: ${chave} ${atribuicaoAntes[chave]} -> ${atribuicaoDepois[chave]}`);
      }
      if (!resultado.trocas) falhar(`web/${posix}: nenhuma troca no bundle de ${codigo}`);
      const sobrando = conferirIds('web', posix, texto, novo);
      const mantidas = Object.values(resultado.mantidas).reduce((a, b) => a + b, 0);
      if (sobrando !== mantidas) falhar(`web/${posix}: ${sobrando} "${NOME_UPSTREAM}" depois, ${mantidas} mantidas`);
      for (const item of TEXTOS_APPS[codigo] ?? []) {
        const de = item.de.replaceAll(NOME_UPSTREAM, nome);
        const achados = novo.split(de).length - 1;
        relatorio.apps.push({ idioma: codigo, chave: item.chave, achados });
        if (achados !== 1) falhar(`web/${posix}: ${item.chave} achado ${achados} vezes (esperado 1; o texto do upstream mudou?)`);
        else novo = novo.replace(de, () => item.para);
      }
      registrar('web', arquivo, contar(texto, NOME), resultado, { idioma: codigo, atribuicao: atribuicaoDepois });
    } else if (['index.html', 'unavailable.html', 'screen.html', 'sw.js', 'public-drive.html', 'wiki-map.html'].includes(posix)) {
      const resultado = trocarNome(texto, nome, { protegerChaves: false });
      novo = resultado.texto;
      const extra = {};
      // Identificadores e sobras conferidos logo depois da troca de nome; o que vem abaixo muda de propósito
      // (og:image, script de idioma) e é conferido à parte.
      const sobrando = conferirIds('web', posix, texto, novo);
      const mantidas = Object.values(resultado.mantidas).reduce((a, b) => a + b, 0);
      if (sobrando !== mantidas) falhar(`web/${posix}: ${sobrando} "${NOME_UPSTREAM}" depois, ${mantidas} mantidas`);
      const esperado = contarIdentificadores(novo);
      if (posix === 'index.html') {
        for (const [chave, valor] of [['og:image', `${url}/og.png`], ['twitter:image', `${url}/og.png`], ['og:image:alt', `O sapo do Bora.Bot ao lado do nome ${nome}.`]]) {
          const meta = trocarMeta(novo, chave, valor);
          if (meta.achados !== 1) falhar(`web/index.html: ${meta.achados} <meta> ${chave} (esperado 1)`);
          if (meta.achados === 1 && chave.endsWith(':image') && /agentes\.chat/.test(novo.slice(novo.indexOf(`"${chave}"`)).split('>')[0])) esperado['url/domínio/endereço']--;
          novo = meta.html;
        }
        for (const chave of ['og:site_name', 'apple-mobile-web-app-title']) {
          if (!new RegExp(`(?:property|name)="${chave}"\\s+content="${nome.replace(/[.]/g, '\\.')}"`).test(novo)) falhar(`web/index.html: ${chave} sem "${nome}"`);
        }
        if (!/<title>[^<]*<\/title>/.test(novo) || !new RegExp(`<title>${nome.replace(/[.]/g, '\\.')}\\b`).test(novo)) falhar('web/index.html: <title> sem o nome');
      }
      if (posix === 'unavailable.html') {
        const ico = icones.get('favicon.ico');
        const png = ico && pngDoIco(ico, 48);
        if (!png) falhar('unavailable.html: favicon.ico de marca/icones sem o PNG de 48 px');
        else {
          const dados = `data:image/png;base64,${png.toString('base64')}`;
          const favicon = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,[^"]*">/g;
          const marcaSvg = /<svg class="mark"[^>]*>[\s\S]*?<\/svg>/g;
          const nFavicon = contar(novo, favicon);
          const nMarca = contar(novo, marcaSvg);
          if (nFavicon !== 1) falhar(`web/unavailable.html: ${nFavicon} favicons SVG embutidos (esperado 1)`);
          if (nMarca !== 1) falhar(`web/unavailable.html: ${nMarca} <svg class="mark"> (esperado 1)`);
          novo = novo.replace(favicon, () => `<link rel="icon" type="image/png" href="${dados}">`)
            .replace(marcaSvg, () => `<img class="mark" src="${dados}" alt="" aria-hidden="true">`);
          extra.marcaEmbutida = nFavicon === 1 && nMarca === 1;
        }
        // Sem pixel: o horizonte (.sky, máscaras em grade) e o spinner de pixels (.orbit) do título saem, e o sapo grande
        // (o apple-touch-icon de 180 px, embutido: com o servidor fora, nada mais carrega) fica acima do título.
        const apple = icones.get('apple-touch-icon.png');
        const orbita = /<svg class="orbit"[^>]*>[\s\S]*?<\/svg>/g;
        const horizonte = /<i class="sky" aria-hidden="true">(?:<i><\/i>)+<\/i>\n/g;
        const achados = { orbita: contar(novo, orbita), horizonte: contar(novo, horizonte), main: contar(novo, /<main>/g), style: contar(novo, /<\/style>/g) };
        for (const [parte, n] of Object.entries(achados)) if (n !== 1) falhar(`web/unavailable.html: ${n} ${parte} (esperado 1; o upstream mudou a página?)`);
        if (!apple) falhar('unavailable.html: sem apple-touch-icon.png em marca/icones');
        else if (Object.values(achados).every((n) => n === 1)) {
          novo = novo.replace(orbita, '').replace(horizonte, '')
            .replace('</style>', () => `${SAPO_INDISPONIVEL}\n</style>`)
            .replace('<main>', () => `<main>\n<img class="sapo" src="data:image/png;base64,${apple.toString('base64')}" alt="" aria-hidden="true" width="96" height="96">`);
          extra.semPixel = true;
        }
      }
      if (posix === 'index.html' || posix === 'unavailable.html') {
        const injecao = injetarIdioma(novo);
        if (injecao.estado === 'sem <head>') falhar(`web/${posix}: sem <head> para o script de idioma`);
        novo = injecao.html;
        relatorio.idioma.push({ arquivo: posix, estado: injecao.estado });
        if (injecao.estado === 'injetado') {
          esperado.agentes_locale += contar(scriptIdioma(), IDENTIFICADORES.agentes_locale);
          esperado['agentes.locale'] += contar(scriptIdioma(), IDENTIFICADORES['agentes.locale']);
        }
        // O servidor marca a página trocando a primeira "<html" (apps/server/src/app.ts): tem de ser a tag.
        if (contar(novo, /<html/g) !== contar(texto, /<html/g) || !/^<!doctype html>\s*<html[\s>]/i.test(novo)) falhar(`web/${posix}: a tag <html mudou`);
        if (contar(novo, new RegExp(MARCA_IDIOMA, 'g')) !== 1) falhar(`web/${posix}: script de idioma não aparece uma vez`);
      }
      if (folha && posix === 'index.html') {
        const ligacao = ligarTema(novo, folha.arquivo);
        if (ligacao.estado !== 'ligado') falhar(`web/index.html: tema não ligado (${ligacao.estado})`);
        novo = ligacao.html;
        relatorio.tema.link = ligacao.estado;
      }
      if (rostosNovos && posix === 'index.html') {
        const ligacao = ligarFolha(novo, rostosNovos.arquivo, MARCA_ROSTOS);
        if (ligacao.estado !== 'ligado') falhar(`web/index.html: rostos não ligados (${ligacao.estado}; esperado 1 </body>)`);
        novo = ligacao.html;
        relatorio.rostos.link = ligacao.estado;
      }
      if (trilhoNovo && posix === 'index.html') {
        const folhaTrilho = ligarFolha(novo, trilhoNovo.folha.arquivo, MARCA_TRILHO);
        const script = folhaTrilho.estado === 'ligado' ? ligarScript(folhaTrilho.html, trilhoNovo.script.arquivo, MARCA_TRILHO) : folhaTrilho;
        if (script.estado !== 'ligado') falhar(`web/index.html: trilho não ligado (${script.estado}; esperado 1 </body>)`);
        novo = script.html;
        relatorio.trilho.link = script.estado;
      }
      if (modsNovos && posix === 'index.html') {
        const script = ligarScript(novo, modsNovos.carregador.arquivo, MARCA_MODS);
        if (script.estado !== 'ligado') falhar(`web/index.html: mods não ligados (${script.estado}; esperado 1 </body>)`);
        novo = script.html;
        relatorio.mods.link = script.estado;
      }
      const final = contarIdentificadores(novo);
      for (const chave of Object.keys(final)) if (final[chave] !== esperado[chave]) falhar(`web/${posix}: ${chave} ${esperado[chave]} esperados, ${final[chave]} no fim`);
      if (posix === 'index.html' && contar(novo, NOME)) falhar(`web/index.html: ${contar(novo, NOME)} "${NOME_UPSTREAM}" no fim (esperado 0)`);
      registrar('web', arquivo, contar(texto, NOME), resultado, extra);
    } else if (posix === 'manifest.webmanifest') {
      const manifesto = marcarManifesto(texto, nome);
      for (const falha of manifesto.falhas) falhar(`web/${posix}: ${falha}`);
      for (const src of manifesto.icones) {
        if (!icones.has(src.replace(/^\//, '').split('/').join(sep))) falhar(`web/${posix}: ícone ${src} sem par em marca/icones (rode marca/gerar-icones.sh)`);
      }
      novo = manifesto.texto;
      conferirIds('web', posix, texto, novo);
      if (contar(novo, NOME)) falhar(`web/${posix}: ${contar(novo, NOME)} "${NOME_UPSTREAM}" no fim (esperado 0)`);
      registrar('web', arquivo, contar(texto, NOME), { trocas: manifesto.falhas.length ? 0 : 5, mantidas: {} }, { feitos: ['manifesto'] });
    } else if (posix.endsWith('.js')) {
      const feitos = [];
      const ajuste = {};
      const achados = contar(texto, PRODUTO_ABA);
      if (achados) {
        produtoAba += achados;
        novo = novo.replace(PRODUTO_ABA, (_, variavel) => `${variavel}=\`${nome}\``);
        feitos.push('nome do título da aba');
      }
      for (const trecho of trechos) {
        if (trecho.arquivo && !trecho.arquivo.test(posix)) continue;
        const n = contar(novo, trecho.padrao);
        if (!n) continue;
        trecho.achados += n;
        trecho.arquivos.push(posix);
        novo = novo.replace(trecho.padrao, trecho.troca);
        feitos.push(`trecho ${trecho.id}`);
        for (const [chave, delta] of Object.entries(trecho.ids ?? {})) ajuste[chave] = (ajuste[chave] ?? 0) + delta * n;
      }
      if (feitos.length) {
        conferirIds('web', posix, texto, novo, ajuste);
        registrar('web', arquivo, contar(texto, NOME), { trocas: feitos.length, mantidas: {} }, { feitos });
      }
    }
    if (familia && (posix.endsWith('.css') || posix === 'unavailable.html')) {
      let trocas = 0;
      for (const [chave, original] of Object.entries(COR_UPSTREAM)) {
        novo = novo.replace(new RegExp(original, 'gi'), () => {
          trocas++;
          return familia[chave];
        });
      }
      if (trocas) relatorio.cores.push({ arquivo: posix, trocas });
    }
    const alterado = novo !== texto;
    saidaWeb.set(arquivo, { bytes: alterado ? Buffer.from(novo, 'utf8') : bytes, alterado });
  }
  if (folha) {
    if (arquivosWeb.includes(folha.arquivo)) falhar(`web: ${folha.arquivo} já existe no dist`);
    saidaWeb.set(folha.arquivo, { bytes: folha.bytes, alterado: true });
    for (const falta of faltasTema(pendentes)) falhar(`tema: ${falta} não existe no dist (o upstream renomeou? revise marca/tema.css)`);
  }
  if (rostosNovos) {
    for (const [arquivo, bytes] of [[rostosNovos.arquivo, rostosNovos.bytes], ...rostosNovos.imagens]) {
      if (arquivosWeb.includes(arquivo)) falhar(`web: ${arquivo} já existe no dist`);
      saidaWeb.set(arquivo, { bytes, alterado: true });
    }
  }
  if (trilhoNovo) {
    for (const { arquivo, bytes } of [trilhoNovo.script, trilhoNovo.folha]) {
      if (arquivosWeb.includes(arquivo)) falhar(`web: ${arquivo} já existe no dist`);
      saidaWeb.set(arquivo, { bytes, alterado: true });
    }
    for (const falta of faltasTrilho(pendentesDoTrilho)) falhar(`trilho: ${falta} não existe no dist (o upstream mudou? revise marca/trilho.css e marca/trilho.js)`);
  }
  if (modsNovos) {
    for (const { arquivo, bytes } of [modsNovos.carregador, ...modsNovos.mods.flatMap((mod) => [mod.js, mod.css])]) {
      if (arquivosWeb.includes(arquivo)) falhar(`web: ${arquivo} já existe no dist`);
      saidaWeb.set(arquivo, { bytes, alterado: true });
    }
    for (const falta of faltasMods(pendentesDosMods)) falhar(`mods: ${falta} não existe no dist (o upstream mudou? revise marca/mods/)`);
  }
  // Conectores novos: cada ícone de marca/conectores/ em connectors/ do dist, que não pode já ter um com o nome.
  for (const icone of await listar(PASTA_CONECTORES)) {
    const arquivo = join('connectors', icone);
    if (arquivosWeb.includes(arquivo)) falhar(`web: ${paraPosix(arquivo)} já existe no dist`);
    saidaWeb.set(arquivo, { bytes: await readFile(join(PASTA_CONECTORES, icone)), alterado: true });
    relatorio.conectores.push(paraPosix(arquivo));
  }
  relatorio.renomeados = renomearAlterados(saidaWeb, arquivosWeb, falhar);
  relatorio.mapas = tirarMapas(saidaWeb, arquivosWeb, falhar);
  // Pré-comprimidos: desde a v0.1.13 o servidor manda <arquivo>.br ou .gz no lugar do arquivo a quem aceita
  // (serveStatic precompressed, apps/server/src/app.ts). O irmão de cada arquivo alterado é regerado do arquivo novo
  // (determinístico); o de um intocado sai igual. Gravado depois do arquivo (a ordem do dist), nunca mais velho.
  for (const [arquivo, { bytes, alterado }] of [...saidaWeb]) {
    if (!alterado) continue;
    for (const [extensao, comprimir] of COMPRESSORES) {
      if (!saidaWeb.has(arquivo + extensao)) continue;
      saidaWeb.set(arquivo + extensao, { bytes: comprimir(bytes), alterado: true });
      relatorio.comprimidos.push(paraPosix(arquivo + extensao));
    }
  }
  if (produtoAba !== 1) falhar(`web: ${produtoAba} PRODUCT_NAME do título da aba nos .js (esperado 1; apps/web/src/i18n/index.ts mudou?)`);
  for (const trecho of trechos) {
    relatorio.trechos.push({ id: trecho.id, achados: trecho.achados, arquivos: trecho.arquivos });
    if (trecho.achados !== 1) falhar(`web: trecho ${trecho.id} achado ${trecho.achados} vezes nos .js (esperado 1; ${trecho.fonte} mudou?)`);
  }
  if (familia && !relatorio.cores.some((item) => item.arquivo.endsWith('.css'))) falhar(`cor: --agent:${COR_UPSTREAM.agent} não achado em nenhum CSS`);

  // 2. E-mails.
  for (const arquivo of arquivosEmail) {
    const bytes = await readFile(join(email, arquivo));
    const posix = paraPosix(arquivo);
    const texto = posix.endsWith('.ts') ? decodificar(bytes) : undefined;
    const alvo = posix === 'layout.ts' || /^words\/[^/]+\.ts$/.test(posix);
    if (texto === undefined || !alvo) {
      saidaEmail.set(arquivo, { bytes, alterado: false });
      continue;
    }
    const resultado = trocarNome(texto, nome, { protegerChaves: false });
    const novo = resultado.texto;
    const sobrando = conferirIds('email', posix, texto, novo);
    const mantidas = Object.values(resultado.mantidas).reduce((a, b) => a + b, 0);
    if (sobrando !== mantidas) falhar(`email/${posix}: ${sobrando} "${NOME_UPSTREAM}" depois, ${mantidas} mantidas`);
    if (posix === 'layout.ts' && !novo.includes(`alt: "${nome}"`)) falhar('email/layout.ts: o alt do logo não virou o nome');
    if (posix !== 'words/index.ts' && posix.startsWith('words/') && !resultado.trocas) falhar(`email/${posix}: nenhuma troca`);
    registrar('email', arquivo, contar(texto, NOME), resultado);
    saidaEmail.set(arquivo, { bytes: novo !== texto ? Buffer.from(novo, 'utf8') : bytes, alterado: novo !== texto });
  }

  // 3. Servidor: cópia inteira do original, conferido por sha256, com uma troca.
  const saidaServidor = new Map();
  for (const item of servidor) {
    const original = await readFile(resolve(origem, item.caminho)).catch(() => undefined);
    if (!original) {
      falhar(`servidor: sem ${item.caminho} na origem`);
      continue;
    }
    const hash = createHash('sha256').update(original).digest('hex');
    if (hash !== item.sha256) {
      falhar(`servidor/${item.caminho}: sha256 ${hash}, esperado ${item.sha256} (o upstream mudou o arquivo: revise a troca; nunca sobreponha outra versão)`);
      continue;
    }
    const texto = original.toString('utf8');
    const achados = texto.split(item.de).length - 1;
    if (achados !== 1) {
      falhar(`servidor/${item.caminho}: o trecho a trocar aparece ${achados} vezes (esperado 1)`);
      continue;
    }
    saidaServidor.set(item.caminho, { bytes: Buffer.from(texto.replace(item.de, () => item.para), 'utf8'), alterado: true });
    relatorio.servidor.push({ caminho: item.caminho, sha256: hash, porque: item.porque });
  }
  // O que o compose monta só leitura por cima da imagem (o web entra por WEB_DIR=<destino>/web).
  relatorio.montagens = [
    { origem: 'email', alvo: `${RAIZ_APP}/${paraPosix(EMAIL)}` },
    ...servidor.map((item) => ({ origem: `${SERVIDOR_DIR}/${item.caminho}`, alvo: `${RAIZ_APP}/${item.caminho}` })),
  ];

  const somar = (area) => relatorio.arquivos.filter((item) => item.area === area).reduce((total, item) => {
    total.antes += item.antes;
    total.trocas += item.trocas;
    for (const [motivo, n] of Object.entries(item.mantidas)) total.mantidas[motivo] = (total.mantidas[motivo] ?? 0) + n;
    return total;
  }, { antes: 0, trocas: 0, mantidas: {} });
  relatorio.totais = {
    web: somar('web'),
    email: somar('email'),
    arquivosWeb: arquivosWeb.length,
    alteradosWeb: [...saidaWeb.values()].filter((item) => item.alterado).length,
    arquivosEmail: arquivosEmail.length,
    alteradosEmail: [...saidaEmail.values()].filter((item) => item.alterado).length,
    servidor: saidaServidor.size,
  };
  relatorio.ok = relatorio.falhas.length === 0;
  if (relatorio.ok && !dryRun) {
    await mkdir(resolve(destino), { recursive: true, mode: 0o755 });
    await escrever({ origem: web, destino: resolve(destino, 'web'), saida: saidaWeb });
    await escrever({ origem: email, destino: resolve(destino, 'email'), saida: saidaEmail });
    await escrever({ origem: resolve(origem), destino: resolve(destino, SERVIDOR_DIR), saida: saidaServidor });
    relatorio.escrito = true;
  }
  return relatorio;
}

// Grava a cópia inteira numa pasta temporária ao lado do alvo e troca no fim (rename).
async function escrever({ origem, destino, saida }) {
  const pai = dirname(destino);
  const temporario = join(pai, `${TEMPORARIO}${randomBytes(6).toString('hex')}`);
  await mkdir(temporario, { recursive: true, mode: 0o755 });
  try {
    for (const [arquivo, { bytes, alterado }] of saida) {
      const alvo = join(temporario, arquivo);
      await mkdir(dirname(alvo), { recursive: true, mode: 0o755 });
      await writeFile(alvo, bytes, { mode: 0o644 });
      // Não alterado: o mtime da imagem (mesmo ETag/Last-Modified do original).
      if (!alterado) {
        const original = await stat(join(origem, arquivo));
        await utimes(alvo, original.atime, original.mtime);
      }
    }
    const antigo = join(pai, `${TEMPORARIO}antigo-${randomBytes(6).toString('hex')}`);
    const existe = await stat(destino).then(() => true, () => false);
    if (existe) await rename(destino, antigo);
    await rename(temporario, destino);
    if (existe) await rm(antigo, { recursive: true, force: true });
  } catch (erro) {
    await rm(temporario, { recursive: true, force: true }).catch(() => {});
    throw erro;
  }
}

export function formatarRelatorio(relatorio) {
  const linhas = [`MARCA ${JSON.stringify(relatorio.nome)} url ${relatorio.url}${relatorio.cor ? ` cor ${relatorio.cor}` : ''} origem ${relatorio.origem}${relatorio.destino ? ` -> ${relatorio.destino}` : ''}${relatorio.dryRun ? ' (dry-run)' : ''}`];
  const mantidasTexto = (m) => Object.entries(m).filter(([, n]) => n).map(([motivo, n]) => `${motivo} ${n}`).join(', ') || '0';
  for (const item of relatorio.arquivos) {
    const extra = [item.idioma && `idioma ${item.idioma}`, ...(item.feitos ?? []), item.marcaEmbutida && 'favicon e marca embutidos'].filter(Boolean).join('; ');
    linhas.push(`  ${item.area}/${item.arquivo}: ${item.antes} "${NOME_UPSTREAM}", ${item.trocas} trocas, mantidas ${mantidasTexto(item.mantidas)}${extra ? ` (${extra})` : ''}`);
  }
  const trocados = relatorio.icones.filter((icone) => icone.trocado).length;
  linhas.push(`  ícones: ${relatorio.icones.length} (${trocados} trocados): ${relatorio.icones.map((icone) => icone.arquivo).join(', ')}`);
  linhas.push(`  idioma ${IDIOMA_PADRAO}: ${relatorio.idioma.map((item) => `${item.arquivo} ${item.estado}`).join(', ') || '-'}`);
  linhas.push(`  cor: ${relatorio.cor ? relatorio.cores.map((item) => `${item.arquivo} ${item.trocas}`).join(', ') : `sem --cor (fica ${COR_UPSTREAM.agent})`}`);
  for (const trecho of relatorio.trechos) linhas.push(`  trecho ${trecho.id}: ${trecho.achados}x em ${trecho.arquivos.join(', ') || '-'}`);
  if (relatorio.runner) linhas.push(`  runner sha256 ${relatorio.runner.sha256} (o --runner-sha256 do agentic-platform muda no mesmo deploy)`);
  linhas.push(`  mapas de código: ${relatorio.mapas?.arquivos ?? 0} .map fora, ${relatorio.mapas?.linhas ?? 0} arquivos sem a linha sourceMappingURL`);
  linhas.push(`  pré-comprimidos regerados (.br/.gz de arquivo alterado): ${relatorio.comprimidos.length}`);
  linhas.push(`  cache: ${Object.keys(relatorio.renomeados).length} arquivos de assets/ com nome novo (alterados pela marca e quem os cita)`);
  linhas.push(`  tema: ${relatorio.tema ? `${relatorio.tema.arquivo} ${relatorio.tema.link ?? 'não ligado'} no index.html, ${relatorio.tema.ancoras} âncoras do upstream conferidas` : 'desligado (--sem-tema)'}`);
  linhas.push(`  rostos: ${relatorio.rostos ? `${relatorio.rostos.arquivo} ${relatorio.rostos.link ?? 'não ligado'} no index.html, ${relatorio.rostos.imagens} imagens em /rostos/` : 'desligado (--sem-rostos)'}`);
  linhas.push(`  trilho: ${relatorio.trilho ? `${relatorio.trilho.script} e ${relatorio.trilho.folha} ${relatorio.trilho.link ?? 'não ligado'} no index.html, ${relatorio.trilho.ancoras} âncoras do upstream conferidas` : 'desligado (--sem-trilho)'}`);
  linhas.push(`  mods: ${relatorio.mods ? `${relatorio.mods.carregador} ${relatorio.mods.link ?? 'não ligado'} no index.html com ${relatorio.mods.nomes.join(', ') || 'nenhum'}, ${relatorio.mods.ancoras} âncoras do upstream conferidas` : 'desligado (--sem-mods)'}`);
  for (const item of relatorio.servidor) linhas.push(`  servidor/${item.caminho}: sha256 ${item.sha256} conferido; ${item.porque}`);
  for (const item of relatorio.pacote) linhas.push(`  pacote ${item.idioma} ${item.chave}: ${item.achados}x`);
  for (const item of relatorio.conectar) linhas.push(`  conectar ${item.idioma} ${item.chave}: ${item.achados}x`);
  for (const item of relatorio.fundo) linhas.push(`  fundo ${item.idioma} ${item.chave}: ${item.achados}x`);
  for (const item of relatorio.tarefas) linhas.push(`  tarefas ${item.idioma} ${item.chave}: ${item.achados}x`);
  linhas.push(`  conectores novos: ${relatorio.conectores.join(', ') || '-'}`);
  for (const item of relatorio.apps) linhas.push(`  apps ${item.idioma} ${item.chave}: ${item.achados}x`);
  const area = (nome, total) => `  ${nome}: ${total.antes} "${NOME_UPSTREAM}", ${total.trocas} trocas, mantidas ${mantidasTexto(total.mantidas)}`;
  const idiomas = relatorio.arquivos.filter((item) => item.idioma);
  linhas.push(area('TOTAL 14 idiomas', {
    antes: idiomas.reduce((a, item) => a + item.antes, 0),
    trocas: idiomas.reduce((a, item) => a + item.trocas, 0),
    mantidas: idiomas.reduce((m, item) => { for (const [k, n] of Object.entries(item.mantidas)) m[k] = (m[k] ?? 0) + n; return m; }, {}),
  }));
  linhas.push(area('TOTAL web', relatorio.totais.web));
  linhas.push(area('TOTAL email', relatorio.totais.email));
  linhas.push(`  arquivos: web ${relatorio.totais.alteradosWeb}/${relatorio.totais.arquivosWeb} alterados, email ${relatorio.totais.alteradosEmail}/${relatorio.totais.arquivosEmail} alterados, servidor ${relatorio.totais.servidor}`);
  linhas.push(`  montagens só leitura (origem no volume -> caminho na imagem); o web entra por WEB_DIR=${relatorio.destino ?? '<destino>'}/web:`);
  for (const montagem of relatorio.montagens) linhas.push(`    ${montagem.origem} -> ${montagem.alvo}`);
  if (relatorio.ok) linhas.push(relatorio.dryRun ? 'OK (dry-run: nada gravado)' : `OK gravado em ${relatorio.destino}/web, ${relatorio.destino}/email e ${relatorio.destino}/${SERVIDOR_DIR}`);
  else linhas.push(...relatorio.falhas.map((falha) => `FALHA ${falha}`), 'FALHOU: nada gravado');
  return linhas.join('\n');
}

function uso(mensagem) {
  return `${mensagem ? `${mensagem}\n` : ''}uso: bun marca/marca.mjs --origem /app --destino /out --nome NOME --url https://host [--cor '#rrggbb'] [--sem-tema] [--sem-rostos] [--sem-trilho] [--sem-mods] [--dry-run]`;
}

export function lerArgumentos(argv) {
  const opcoes = { dryRun: false, tema: true, rostos: true, trilho: true, mods: true };
  const valores = { '--origem': 'origem', '--destino': 'destino', '--nome': 'nome', '--url': 'url', '--cor': 'cor' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') opcoes.dryRun = true;
    else if (arg === '--sem-tema') opcoes.tema = false;
    else if (arg === '--sem-rostos') opcoes.rostos = false;
    else if (arg === '--sem-trilho') opcoes.trilho = false;
    else if (arg === '--sem-mods') opcoes.mods = false;
    else if (valores[arg]) {
      if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(uso(`${arg} sem valor`));
      opcoes[valores[arg]] = argv[++i];
    } else throw new Error(uso(`argumento desconhecido ${arg}`));
  }
  for (const obrigatorio of ['origem', 'nome', 'url']) if (!opcoes[obrigatorio]) throw new Error(uso(`falta --${obrigatorio}`));
  if (!opcoes.dryRun && !opcoes.destino) throw new Error(uso('falta --destino'));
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
    const relatorio = await marcar(opcoes);
    (relatorio.ok ? console.log : console.error)(formatarRelatorio(relatorio));
    return relatorio.ok ? 0 : 1;
  } catch (erro) {
    console.error(`marca: FALHA ${erro.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await principal(process.argv.slice(2));
}
