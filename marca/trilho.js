// O corpo do script do trilho (marca/trilho.mjs, montarScript): as constantes e as funções puras vêm na frente, na
// mesma função. Roda no navegador e na janela do app do Mac, antes do módulo do app.
const janela = window;
const doc = document;
const raiz = doc.documentElement;
const buscar = janela.fetch;
const CONTAGEM = /^\/api\/app\/organizations\/([^/]+)\/notifications\/count$/;
const PROPRIO = 'bora.iconeProprio';
const estado = {
  me: null,
  contagens: [],
  atual: orgDaRota(location.pathname),
  lendoMe: false,
  lidoEm: 0,
  assinatura: '',
  logoAba: null,
  iconeAba: null,
  hrefApp: null,
  dock: undefined,
  dockComLogo: false,
};
let trilho = null;
let agendado = false;

function textos() {
  const idioma = (raiz.lang || navigator.language || '').toLowerCase();
  return idioma.startsWith('pt') ? TEXTOS['pt-BR'] : TEXTOS.en;
}

function agendar() {
  if (agendado) return;
  agendado = true;
  queueMicrotask(() => {
    agendado = false;
    desenharTrilho();
    trocarIcones();
  });
}

function receber(caminho, dados) {
  if (!dados || typeof dados !== 'object') return;
  if (caminho === '/api/app/me') {
    if (Array.isArray(dados.organizations)) estado.me = dados;
  } else if (caminho === '/api/app/me/unread') {
    if (Array.isArray(dados.organizations)) estado.contagens = dados.organizations;
  } else {
    const orgId = decodeURIComponent(CONTAGEM.exec(caminho)[1]);
    if (typeof dados.unread !== 'number') return;
    estado.contagens = [...estado.contagens.filter((c) => c.orgId !== orgId), { orgId, unread: dados.unread, waiting: dados.waiting ?? 0 }];
  }
  agendar();
}

function ler(caminho) {
  return buscar
    .call(janela, caminho, { credentials: 'same-origin', headers: { accept: 'application/json' } })
    .then((resposta) => (resposta.ok ? resposta.json() : null))
    .then((dados) => receber(caminho, dados), () => {});
}

function lerContagens() {
  if (!estado.me || !estado.atual || Date.now() - estado.lidoEm < 5000) return;
  estado.lidoEm = Date.now();
  ler('/api/app/me/unread');
}

function lerMe() {
  if (estado.lendoMe) return;
  estado.lendoMe = true;
  ler('/api/app/me').then(() => {
    estado.lendoMe = false;
    lerContagens();
  });
}

// Cada resposta que o app recebe do /me, do /me/unread e da contagem de um workspace também é lida aqui.
janela.fetch = function (entrada, opcoes) {
  const resposta = buscar.apply(janela, arguments);
  let caminho = '';
  try {
    const url = new URL(typeof entrada === 'string' || entrada instanceof URL ? entrada : entrada.url, location.href);
    const metodo = (opcoes?.method ?? (typeof entrada === 'object' && !(entrada instanceof URL) ? entrada.method : undefined) ?? 'GET').toUpperCase();
    if (url.origin === location.origin && metodo === 'GET') caminho = url.pathname;
  } catch {}
  if (caminho === '/api/app/me' || caminho === '/api/app/me/unread' || CONTAGEM.test(caminho)) {
    resposta.then((r) => (r.ok ? r.clone().json() : null)).then((dados) => receber(caminho, dados), () => {});
  }
  return resposta;
};

function mudouRota() {
  const atual = orgDaRota(location.pathname);
  if (atual === estado.atual) return;
  estado.atual = atual;
  if (atual && !estado.me) lerMe();
  agendar();
}
for (const nome of ['pushState', 'replaceState']) {
  const original = history[nome];
  history[nome] = function () {
    const volta = original.apply(this, arguments);
    mudouRota();
    return volta;
  };
}
janela.addEventListener('popstate', mudouRota);
janela.addEventListener('focus', lerContagens);
setInterval(() => {
  if (doc.visibilityState === 'visible') lerContagens();
}, 60000);

// --- O trilho ---

function irPara(caminho) {
  const chave = Math.random().toString(36).slice(2, 9);
  history.pushState({ key: chave, __TSR_key: chave, __TSR_index: (history.state?.__TSR_index ?? 0) + 1 }, '', caminho);
}

function mac(pedido) {
  const tauri = janela.__TAURI_INTERNALS__;
  if (!janela.__agentesDesktop || typeof tauri?.invoke !== 'function') return Promise.reject(new Error('fora do app'));
  return tauri.invoke('this_mac', { request: pedido });
}

// O "+": Adicionar workspace no app do Mac que lista workspaces (ADR 0154), Novo workspace para quem pode criar.
function acaoMais() {
  if (janela.__agentesDesktop?.workspaces === true) return 'adicionar';
  return estado.me?.user?.canCreateWorkspace === false ? null : 'novo';
}

function botaoDoItem(item, t) {
  const botao = doc.createElement('button');
  botao.type = 'button';
  botao.className = 'bora-trilho__item';
  botao.dataset.org = item.id;
  botao.title = item.nome;
  botao.setAttribute('aria-label', item.naoLidas ? t.naoLidas.replace('{nome}', item.nome).replace('{n}', String(item.naoLidas)) : item.nome);
  if (item.atual) botao.setAttribute('aria-current', 'page');
  const marca = doc.createElement('span');
  marca.className = `bora-trilho__marca bora-trilho__${item.logo ? (tintaClara(item.logo) ? 'clara' : 'escura') : 'padrao'}`;
  const imagem = doc.createElement('img');
  imagem.src = item.logo || MARCA_PADRAO;
  imagem.alt = '';
  imagem.decoding = 'async';
  marca.append(imagem);
  botao.append(marca);
  const rotulo = rotuloContagem(item.naoLidas);
  if (rotulo) {
    const contagem = doc.createElement('span');
    contagem.className = 'bora-trilho__contagem';
    contagem.setAttribute('aria-hidden', 'true');
    contagem.textContent = rotulo;
    botao.append(contagem);
  }
  return botao;
}

function botaoMais(acao, t) {
  const botao = doc.createElement('button');
  botao.type = 'button';
  botao.className = 'bora-trilho__mais';
  botao.dataset.mais = acao;
  botao.title = t[acao];
  botao.setAttribute('aria-label', t[acao]);
  return botao;
}

function clicar(evento) {
  const botao = evento.target.closest('button');
  if (!botao) return;
  if (botao.dataset.org) {
    if (botao.dataset.org !== estado.atual) irPara(`/org/${encodeURIComponent(botao.dataset.org)}`);
  } else if (botao.dataset.mais === 'adicionar') mac({ kind: 'addWorkspace' }).catch(() => {});
  else if (botao.dataset.mais === 'novo') irPara('/onboarding');
}

function desenharTrilho() {
  const itens = estado.me && estado.atual ? itensDoTrilho(estado.me.organizations, estado.contagens, estado.atual) : [];
  if (!itens.some((item) => item.atual)) {
    raiz.removeAttribute('data-bora-trilho');
    return;
  }
  const t = textos();
  const mais = acaoMais();
  if (!trilho) {
    trilho = doc.createElement('nav');
    trilho.className = 'bora-trilho';
    // O tooltip do app (packages/ui title-tips) ao lado do trilho, como o da coluna de ícones da barra lateral.
    trilho.dataset.tipSide = 'right';
    trilho.addEventListener('click', clicar);
    doc.body.append(trilho);
  }
  trilho.setAttribute('aria-label', t.trilho);
  raiz.setAttribute('data-bora-trilho', '');
  const assinatura = JSON.stringify([itens, mais, t.trilho === TEXTOS.en.trilho && t.novo]);
  if (assinatura === estado.assinatura) return;
  estado.assinatura = assinatura;
  const lista = doc.createElement('div');
  lista.className = 'bora-trilho__lista';
  lista.append(...itens.map((item) => botaoDoItem(item, t)));
  trilho.replaceChildren(lista, ...(mais ? [botaoMais(mais, t)] : []));
}

// --- Ícones: a aba e o Dock ---

function carregar(src) {
  return new Promise((pronto, falha) => {
    const imagem = new Image();
    imagem.onload = () => pronto(imagem);
    imagem.onerror = falha;
    imagem.src = src;
  });
}

function tela(lado) {
  const canvas = doc.createElement('canvas');
  canvas.width = lado;
  canvas.height = lado;
  return [canvas, canvas.getContext('2d')];
}

function porLogo(g, imagem, margem, lado) {
  const caixa = encaixe(imagem.naturalWidth || imagem.width, imagem.naturalHeight || imagem.height, margem, lado);
  g.drawImage(imagem, caixa.x, caixa.y, caixa.w, caixa.h);
}

// A placa de canto 22% (a aba, a janela no Windows e no Linux) com o logo dentro, a 12% da borda.
function placaRedonda(imagem, logo, lado) {
  const [canvas, g] = tela(lado);
  g.beginPath();
  g.roundRect(0, 0, lado, lado, lado * 0.22);
  g.fillStyle = placaDoLogo(logo);
  g.fill();
  porLogo(g, imagem, lado * 0.12, lado * 0.76);
  return canvas;
}

// O Dock: o squircle do macOS na grade de 1024 (corpo de 100 a 924), com a sombra do agentDesktopPictures do upstream.
function placaDock(imagem, logo) {
  const lado = 512;
  const u = lado / 1024;
  const [canvas, g] = tela(lado);
  const squircle = () => {
    const c = lado / 2;
    const a = 412 * u;
    g.beginPath();
    for (let i = 0; i <= 360; i++) {
      const angulo = (i / 360) * Math.PI * 2;
      const cos = Math.cos(angulo);
      const sin = Math.sin(angulo);
      const x = c + a * Math.sign(cos) * Math.abs(cos) ** (2 / 5);
      const y = c + a * Math.sign(sin) * Math.abs(sin) ** (2 / 5);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  };
  g.save();
  squircle();
  g.shadowColor = 'rgba(0, 0, 0, 0.3)';
  g.shadowBlur = 26 * u;
  g.shadowOffsetY = 10 * u;
  g.fillStyle = placaDoLogo(logo);
  g.fill();
  g.restore();
  squircle();
  g.clip();
  porLogo(g, imagem, 220 * u, 584 * u);
  return canvas;
}

const base64 = (canvas) => canvas.toDataURL('image/png').slice('data:image/png;base64,'.length);

function linkIcone() {
  return doc.querySelector('link[rel="icon"]');
}

// O app regrava o href (lib/app-icon.ts show): o dele fica guardado e o logo volta.
const linkInicial = linkIcone();
if (linkInicial) {
  estado.hrefApp = linkInicial.getAttribute('href');
  new MutationObserver(() => {
    const href = linkInicial.getAttribute('href');
    if (href === estado.iconeAba) return;
    estado.hrefApp = href;
    if (estado.iconeAba) linkInicial.setAttribute('href', estado.iconeAba);
  }).observe(linkInicial, { attributes: true, attributeFilter: ['href'] });
}

function trocarAba(logo) {
  if (!linkInicial || logo === estado.logoAba) return;
  estado.logoAba = logo;
  if (!logo) {
    estado.iconeAba = null;
    if (estado.hrefApp !== null) linkInicial.setAttribute('href', estado.hrefApp);
    return;
  }
  carregar(logo)
    .then((imagem) => {
      if (estado.logoAba !== logo) return;
      estado.iconeAba = placaRedonda(imagem, logo, 64).toDataURL('image/png');
      linkInicial.setAttribute('href', estado.iconeAba);
    })
    .catch(() => {});
}

// O que o app do Mac guarda agora: nosso logo (ID_LOGO) ou o ícone da pessoa, que fica guardado para a volta.
const inicioDock =
  janela.__agentesDesktop?.appIcon === true
    ? mac({ kind: 'appIcon' })
        .then((guardado) => {
          if (guardado?.agent?.id === ID_LOGO) return (estado.dockComLogo = true);
          try {
            if (typeof guardado?.icon === 'string') localStorage.setItem(PROPRIO, guardado.icon);
            else localStorage.removeItem(PROPRIO);
          } catch {}
          return false;
        })
        .catch(() => null)
    : null;

function trocarDock(org) {
  if (!inicioDock) return;
  const chave = org?.logo ? `${org.id} ${org.logo} ${org.name}` : '';
  if (chave === estado.dock) return;
  estado.dock = chave;
  inicioDock.then((comLogo) => {
    if (comLogo === null || estado.dock !== chave) return;
    if (!chave) {
      if (!estado.dockComLogo) return;
      let proprio = null;
      try {
        proprio = localStorage.getItem(PROPRIO);
      } catch {}
      mac(pedidoDoIcone(null, null, proprio)).then(() => { estado.dockComLogo = false; }, () => {});
      return;
    }
    carregar(org.logo)
      .then((imagem) => {
        if (estado.dock !== chave) return;
        const figuras = { dock: base64(placaDock(imagem, org.logo)), window: base64(placaRedonda(imagem, org.logo, 256)) };
        return mac(pedidoDoIcone(org, figuras)).then(() => { estado.dockComLogo = true; });
      })
      .catch(() => {});
  });
}

function trocarIcones() {
  const org = estado.atual ? estado.me?.organizations.find((o) => o.id === estado.atual) : undefined;
  trocarAba(org?.logo || null);
  if (org || !estado.atual) trocarDock(org);
}

if (estado.atual) lerMe();
