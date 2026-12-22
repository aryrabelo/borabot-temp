// Mod loja: o item "Loja Bora"/"Bora Store" na coluna principal da barra lateral, logo depois da lista (.sidebar__main >
// .sidebar__scroll; na v0.1.33 o .sidebar__foot é filho do nav, que é grid, e lá o item sai da coluna), com link para
// /bora/loja?org=<id> na mesma aba (a página é do `bora`, fora do roteador do app). O carregador (marca/mods.js) só o
// liga quando /bora/loja.json?org= dá 200, e chama ligar de novo com outro org ao trocar de workspace: o item fica no
// DOM e só o link muda. Ícone `apps` do upstream (packages/ui icons), com a classe do ícone vizinho.
// - Trilho recolhido (.sidebar[data-rail="true"]): `hidden` aqui mesmo, sem depender do mod.css chegar.
// - Idioma: o rótulo segue o lang do <html>, que o app regrava ao trocar de idioma.
// - Observa a lateral (filhos e data-rail) e, no body, só se a lateral saiu do documento (O(1) por lote de mutações):
//   o React pode trocar a lateral ou qualquer ancestral dela. Sem lateral, procura no body até ela aparecer.
(function () {
  'use strict';
  const TEXTOS = { 'pt-BR': 'Loja Bora', en: 'Bora Store' };
  const SVG = 'http://www.w3.org/2000/svg';
  const FORMAS = [
    ['rect', { x: '3.5', y: '3.5', width: '5.5', height: '5.5', rx: '1.6' }],
    ['rect', { x: '3.5', y: '11', width: '5.5', height: '5.5', rx: '1.6' }],
    ['rect', { x: '11', y: '11', width: '5.5', height: '5.5', rx: '1.6' }],
    ['path', { d: 'M13.75 3.5v5.5M11 6.25h5.5' }],
  ];
  const raiz = document.documentElement;
  let org = null;
  let item = null;
  let rotulo = null;
  let lateral = null;
  const observadores = [];

  const texto = () => ((raiz.lang || '').toLowerCase().startsWith('pt') ? TEXTOS['pt-BR'] : TEXTOS.en);
  const href = () => `/bora/loja?org=${encodeURIComponent(org)}`;

  function montar() {
    const link = document.createElement('a');
    link.className = 'sidebar__item bora-loja';
    link.href = href();
    const icone = document.createElementNS(SVG, 'svg');
    const vizinho = lateral.querySelector('.sidebar__item svg');
    if (vizinho?.getAttribute('class')) icone.setAttribute('class', vizinho.getAttribute('class'));
    icone.setAttribute('viewBox', '0 0 20 20');
    icone.setAttribute('aria-hidden', 'true');
    icone.setAttribute('focusable', 'false');
    for (const [tag, atributos] of FORMAS) {
      const forma = document.createElementNS(SVG, tag);
      for (const [nome, valor] of Object.entries(atributos)) forma.setAttribute(nome, valor);
      icone.append(forma);
    }
    rotulo = document.createElement('span');
    rotulo.className = 'sidebar__item-label';
    rotulo.textContent = texto();
    link.append(icone, rotulo);
    return link;
  }

  function parar() {
    for (const observador of observadores.splice(0)) observador.disconnect();
  }

  function observar(alvo, opcoes, funcao) {
    const observador = new MutationObserver(funcao);
    observador.observe(alvo, opcoes);
    observadores.push(observador);
  }

  // Põe (ou devolve, se o React o tirou) o item depois da lista e acerta o hidden pelo trilho.
  function colocar() {
    if (!lateral?.isConnected) return procurar();
    const lista = lateral.querySelector('.sidebar__main > .sidebar__scroll');
    if (!lista) return;
    item ??= montar();
    item.hidden = lateral.getAttribute('data-rail') === 'true';
    if (!(item.isConnected && lista.nextElementSibling === item)) lista.after(item);
  }

  // Acha a lateral e passa a olhar ela; no body, só se ela saiu do documento. Sem ela, procura no body até aparecer.
  function procurar() {
    parar();
    observar(raiz, { attributes: true, attributeFilter: ['lang'] }, () => {
      if (rotulo) rotulo.textContent = texto();
    });
    lateral = document.querySelector('nav.sidebar');
    if (!lateral) return observar(document.body, { childList: true, subtree: true }, () => {
      if (document.querySelector('nav.sidebar')) procurar();
    });
    item?.remove();
    item = null;
    observar(lateral, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-rail'] }, colocar);
    observar(document.body, { childList: true, subtree: true }, () => {
      if (lateral && !lateral.isConnected) procurar();
    });
    colocar();
  }

  function desligar() {
    parar();
    item?.remove();
    item = null;
    rotulo = null;
    lateral = null;
    org = null;
  }

  globalThis.__boraMods.registrar('loja', {
    ligar(novo) {
      const jaLigado = org !== null;
      org = novo;
      if (!jaLigado) return procurar();
      if (item) item.href = href();
    },
    desligar,
  });
})();
