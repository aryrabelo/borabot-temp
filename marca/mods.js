// Corpo do carregador de mods (marca/mods.mjs monta o script com MANIFESTO, MODS_JSON e as funções puras na frente).
const registrados = {};
const ligados = new Map();
const folhas = new Map();
const carregados = new Set();
// A escolha de cada org (promessa da lista de nomes): uma leitura por workspace aberto.
const escolhas = new Map();
let orgAtual = null;
let geracao = 0;

globalThis.__boraMods = {
  registrar(nome, api) {
    if (!Object.hasOwn(MANIFESTO, nome) || registrados[nome]) return;
    registrados[nome] = api;
    if (ligados.has(nome)) api.ligar(ligados.get(nome));
  },
};

// Liga, ou só passa o org novo a um mod já ligado (ele atualiza no lugar, sem sair do DOM).
function ligar(nome, org) {
  const arquivos = MANIFESTO[nome];
  if (ligados.get(nome) === org) return;
  ligados.set(nome, org);
  if (!folhas.has(nome)) {
    const folha = document.createElement('link');
    folha.rel = 'stylesheet';
    folha.href = arquivos.css;
    folha.integrity = arquivos.sha256.css;
    folha.setAttribute('data-bora-mod', nome);
    document.head.append(folha);
    folhas.set(nome, folha);
  }
  if (registrados[nome]) registrados[nome].ligar(org);
  else if (!carregados.has(nome)) {
    carregados.add(nome);
    const script = document.createElement('script');
    script.src = arquivos.js;
    script.integrity = arquivos.sha256.js;
    script.setAttribute('data-bora-mod', nome);
    document.head.append(script);
  }
}

function desligar(nome) {
  ligados.delete(nome);
  folhas.get(nome)?.remove();
  folhas.delete(nome);
  registrados[nome]?.desligar();
}

const ler = (caminho, org) => fetch(`${caminho}?org=${encodeURIComponent(org)}`, { credentials: 'same-origin', headers: { accept: 'application/json' } });

function escolher(org) {
  const sempreOk = {};
  return Promise.all([
    ler(MODS_JSON, org).then((resposta) => (resposta.status === 200 ? resposta.json().then(nomesDaResposta) : []), () => []).catch(() => []),
    ...Object.keys(MANIFESTO)
      .filter((nome) => MANIFESTO[nome].sempre)
      .map((nome) => ler(MANIFESTO[nome].sempre, org).then((resposta) => { sempreOk[nome] = resposta.status === 200; }, () => {})),
  ]).then(([instalados]) => escolherMods(MANIFESTO, instalados, sempreOk));
}

async function atualizar() {
  const org = orgUuid(location.pathname);
  if (org === orgAtual) return;
  orgAtual = org;
  const minha = ++geracao;
  if (!escolhas.has(org) && org) escolhas.set(org, escolher(org));
  const nomes = org ? await escolhas.get(org) : [];
  if (minha !== geracao) return;
  for (const nome of [...ligados.keys()]) if (!nomes.includes(nome)) desligar(nome);
  for (const nome of nomes) ligar(nome, org);
}

for (const nome of ['pushState', 'replaceState']) {
  const original = history[nome];
  history[nome] = function () {
    const resultado = original.apply(this, arguments);
    atualizar();
    return resultado;
  };
}
globalThis.addEventListener('popstate', atualizar);
atualizar();
