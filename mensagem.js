// A mensagem é um único elemento fixo. Cada seção tem uma "doca" (lugar e texto).
// A rolagem leva a mensagem de uma doca à outra: muda posição, tamanho e texto.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const msg = $('.mensagem'), rotulo = $('small', msg), texto = $('b', msg), entrada = $('.m-grande input'), nav = $('.nav'), botaoSeguir = $('.seguir');
const calmo = matchMedia('(prefers-reduced-motion:reduce)');
const docas = $$('[data-doca]').map(el => ({ el, id: el.dataset.doca, secao: el.closest('section') }));
let falas = {};

// Leitor por regras, como o do Grana Leve: acha o valor e onde foi gasto.
function ler(frase) {
  const v = frase.match(/\d+(?:[.,]\d{1,2})?/), onde = frase.match(/\b(?:no|na|em|com|de)\s+([^\d]+)$/i);
  const valor = v && Number(v[0].replace(',', '.'));
  const reais = valor == null ? 'sem valor' : 'R$ ' + valor.toFixed(2).replace('.', ',');
  const lugar = onde ? onde[1].trim() : 'gasto';
  const curto = lugar.length > 12 ? lugar.slice(0, 11) + '…' : lugar;
  return {
    mensagem: ['', frase], chegada: ['Nova mensagem', frase], chamado: ['Registrado no Redmine', frase],
    gasto: ['', curto[0].toUpperCase() + curto.slice(1), valor == null ? reais : '- ' + reais],
    previsao: ['Previsão da feira', reais], pedido: ['Resposta 201', 'Pedido criado'],
    recebe: ['', frase], entende: ['', valor == null ? curto : `${v[0]} reais, ${curto}`],
    guarda: ['', 'gasto salvo'], mostra: ['', valor == null ? reais : '- ' + reais], fim: ['', ''],
  };
}

const celular = () => innerWidth <= 820;
const secoes = $$('section'), etapas = $$('.etapa'), grande = $('.m-grande');
// No celular a barra de endereço some e volta durante a rolagem: a altura só é relida quando a largura muda.
let largura = 0, altura = 0, faixas = [];
function medir() {
  if (!celular() || innerWidth !== largura) { largura = innerWidth; altura = innerHeight; }
  const passos = $('.passos'), extra = passos.offsetHeight - altura;
  const regua = document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:absolute;top:0;visibility:hidden;height:100lvh' }));
  const maior = regua.offsetHeight || altura; regua.remove(); // altura da tela com a barra escondida
  const fundo = document.documentElement.scrollHeight - maior;
  let n = 0;
  for (const d of docas) {
    const topo = d.secao.offsetTop;
    const r = d.el.getBoundingClientRect();
    d.caixa = { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height }; // lugar na página
    d.letra = letra(d, r);
    d.em = d.secao === passos
      ? celular() ? Math.max(topo, r.top + r.height / 2 + scrollY - altura * .5) // no celular a lista rola normalmente
        : topo + extra * (n++ / 3) * .85
      : d.id === 'fim' ? (celular() ? Math.min(topo, fundo) : topo) : Math.max(topo, r.bottom + scrollY - (celular() ? altura - 84 : altura * .97)); // no celular, espera a doca aparecer acima do botão Seguir
  }
  // voo = trecho de rolagem em que a mensagem viaja. No computador é o caminho todo;
  // no celular é só a chegada, para ela não passar por cima do texto que a pessoa está lendo.
  docas.forEach((d, k) => {
    if (!k) return;
    const caminho = d.em - docas[k - 1].em, dentro = d.em - d.secao.offsetTop;
    d.voo = !celular() ? caminho : Math.min(caminho, d.secao !== passos && dentro > 40 ? Math.min(dentro, altura * .6) : altura * .5);
  });
  faixas = secoes.map(el => ({ el, topo: el.offsetTop, fim: el.offsetTop + el.offsetHeight }));
}

const mistura = (a, b, p) => a + (b - a) * p;
const suave = p => p * p * (3 - 2 * p);
const limite = p => Math.min(1, Math.max(0, p));
const letra = (d, r) => { // tamanho do texto cabe sempre na doca
  if (d.id === 'fim') return 28;
  const f = falas[d.id], n = f[1].length + (f[2] ? f[2].length + 3 : 0);
  if (d.id === 'mensagem') return parseFloat(getComputedStyle(entrada).fontSize);
  return Math.min(r.height * (f[0] ? .3 : .42), 30, (r.width - 40) / (n * .56));
};

// Só mexe na página quando o valor muda: escrever à toa custa caro no celular.
const feito = new Map();
const mudou = (nome, valor) => feito.get(nome) !== valor && (feito.set(nome, valor), true);

// No celular o balão persegue a rolagem com suavidade (posto = parada + trecho do voo) e fica preso à página,
// então nunca treme, mesmo quando o aparelho atrasa um quadro.
let posto = null, antes = 0;
function desenhar(agora) {
  const y = scrollY, solto = celular();
  let i = 0;
  while (i < docas.length - 2 && y >= docas[i + 1].em) i++;
  let p = limite(((y - docas[i + 1].em) / docas[i + 1].voo + .92) / .84);
  p = calmo.matches ? Math.round(p) : p;
  if (solto && !calmo.matches && posto != null) {
    const falta = i + p - posto;
    if (Math.abs(falta) > .002) {
      const dt = agora ? Math.min(50, agora - antes || 16) : 0;
      posto += falta * (1 - Math.exp(-dt / 70));
      i = Math.min(Math.floor(posto), docas.length - 2); p = posto - i;
      agendar();
    } else posto = i + p;
  } else posto = i + p;
  antes = agora || antes;
  const a = docas[i], b = docas[i + 1];
  p = calmo.matches ? p : suave(p);

  const ra = solto ? a.caixa : a.el.getBoundingClientRect(), rb = solto ? b.caixa : b.el.getBoundingClientRect(), s = msg.style;
  const la = solto ? a.letra : letra(a, ra), lb = solto ? b.letra : letra(b, rb);
  const escondida = i === 0 && p === 0;
  if (mudou('solto', solto)) s.position = solto ? 'absolute' : '';
  s.transform = `translate3d(${mistura(ra.left, rb.left, p)}px,${mistura(ra.top, rb.top, p)}px,0)`;
  const larg = mistura(ra.width, rb.width, p) + 'px', alt = mistura(ra.height, rb.height, p) + 'px';
  if (mudou('larg', larg)) s.width = larg;
  if (mudou('alt', alt)) s.height = alt;
  const reto = b.id === 'fim' && p > .97, chegada = b.id === 'fim' ? limite(p * 1.25) * 100 + '%' : '0%';
  if (mudou('reto', reto)) s.borderRadius = reto ? '0' : '';
  if (mudou('chegada', chegada)) s.setProperty('--chegada', chegada); // no tema escuro a mensagem escurece ao tomar a tela
  if (mudou('escondida', escondida)) { s.visibility = escondida ? 'hidden' : 'visible'; grande.style.visibility = escondida ? '' : 'hidden'; }

  // O texto é apagado e digitado de novo no ritmo da rolagem.
  const d = p < .5 ? a : b, f = falas[d.id], q = limite(p < .5 ? (.5 - p) / .2 : (p - .5) / .2);
  const corte = t => t.slice(0, Math.ceil(t.length * q));
  const cima = q > .6 ? f[0] : '', partes = (f[2] ? [f[1], f[2]] : [f[1]]).map(corte), corpo = mistura(la, lb, p) + 'px';
  if (mudou('cima', cima)) rotulo.textContent = cima;
  if (mudou('partes', partes.join('\n'))) {
    msg.classList.toggle('linha', !!f[2]);
    texto.replaceChildren(...partes.map(t => Object.assign(document.createElement('span'), { textContent: t })));
  }
  if (mudou('corpo', corpo)) texto.style.fontSize = corpo;

  const chegou = b.id === 'fim' && p > .9;
  if (mudou('chegou', chegou)) docas.at(-1).secao.classList.toggle('chegou', chegou);
  const ativo = p < .5 ? a.id : b.id;
  if (mudou('ativo', ativo)) etapas.forEach((e, n) => e.classList.toggle('ativa', ['recebe', 'entende', 'guarda', 'mostra'][n] === ativo));
  const em = v => faixas.find(s => s.topo <= y + v && s.fim > y + v)?.el, tema = document.documentElement.dataset.tema;
  const noTopo = em(50), embaixo = em(innerHeight - 40), escuro = s => !!s && s.matches('.fundo,.grana'), tomou = b.id === 'fim' && p > .97;
  if (mudou('topo', noTopo) | mudou('temaTopo', tema) | mudou('tomou', tomou)) {
    const cor = noTopo && getComputedStyle(noTopo).backgroundColor;
    nav.classList.toggle('clara', escuro(noTopo));
    nav.style.setProperty('--cor', !cor || cor === 'rgba(0, 0, 0, 0)' ? (tomou ? 'var(--fim)' : 'var(--raso)') : cor);
  }
  if (mudou('embaixo', embaixo) | mudou('temaEmbaixo', tema)) {
    botaoSeguir.classList.toggle('clara', escuro(embaixo));
    if (embaixo) botaoSeguir.style.setProperty('--anel', getComputedStyle(embaixo).backgroundColor); // separa o botão do que estiver atrás
  }
  const pronto = (i > 0 || p > .5) && !(b.id === 'fim' && p > .3);
  if (mudou('pronto', pronto)) botaoSeguir.classList.toggle('pronto', pronto);
}

let pedido = 0;
const agendar = () => { if (!pedido) pedido = requestAnimationFrame(t => { pedido = 0; desenhar(t); }); };
if (!calmo.matches) document.documentElement.classList.add('animado');
const refazer = () => { falas = ler(entrada.value.trim() || 'gastei 30 no mercado'); medir(); agendar(); };
addEventListener('scroll', agendar, { passive: true });
addEventListener('resize', () => celular() && innerWidth === largura ? agendar() : refazer());
new ResizeObserver(refazer).observe(document.body); // imagem ou fonte que chega depois muda os lugares
entrada.addEventListener('input', refazer);
entrada.addEventListener('keydown', e => { if (e.key === 'Enter') { entrada.blur(); seguir(); } });
refazer(); document.fonts?.ready.then(refazer); addEventListener('load', refazer);

// Seguir: rola até a próxima parada, devagar o bastante para ver a mensagem viajar.
// No celular há seções mais altas que a tela: ali ele também para no começo, no meio e no fim delas.
function paradas() {
  const fundo = document.documentElement.scrollHeight - innerHeight, pontos = docas.map(d => Math.min(d.em, fundo));
  if (celular()) for (const s of $$('section')) {
    const ini = s.offsetTop, fim = Math.min(ini + s.offsetHeight - innerHeight, fundo);
    if (s.id === 'contato') continue;
    for (const y of [ini, fim]) if (y >= ini && !pontos.some(q => Math.abs(q - y) < 40)) pontos.push(y);
    const dela = pontos.filter(q => q >= ini - 1 && q <= Math.max(ini, fim) + 1).sort((a, b) => a - b);
    dela.forEach((q, k) => { const vao = dela[k + 1] - q, n = Math.ceil(vao / (innerHeight * .78)); for (let m = 1; m < n; m++) pontos.push(q + vao * m / n); });
  }
  return pontos.sort((a, b) => a - b);
}
let indo = null; // { ate, quadro } enquanto rola sozinho
const parar = () => { if (indo) cancelAnimationFrame(indo.quadro); indo = null; };
function seguir() {
  const de = scrollY, base = indo ? indo.ate : de, ate = paradas().find(y => y > base + 8);
  if (ate == null) return;
  parar();
  if (calmo.matches) return scrollTo({ top: ate, behavior: 'instant' });
  const ms = Math.min(1100, 600 + Math.abs(ate - de) * .4), t0 = performance.now();
  indo = { ate };
  (function passo(t) {
    const p = limite((t - t0) / ms);
    scrollTo({ top: mistura(de, ate, suave(p)), behavior: 'instant' });
    if (p < 1) indo.quadro = requestAnimationFrame(passo); else indo = null;
  })(t0);
}
for (const ev of ['wheel', 'touchstart']) addEventListener(ev, e => { if (!e.target.closest?.('.seguir')) parar(); }, { passive: true }); // quem rola manda
addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End)/.test(e.key)) parar(); });
botaoSeguir.addEventListener('click', seguir);
$('[data-seguir]').addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); seguir(); });
$$('.nav a,.volta').forEach(a => a.addEventListener('click', parar));

// Entrada: a mensagem é digitada uma vez.
if (!calmo.matches && scrollY < 10 && !location.search.includes('parado')) {
  const frase = entrada.value; let n = 0; entrada.value = '';
  let t;
  (window.abertura || Promise.resolve()).then(() => t = setInterval(() => {
    if (document.activeElement === entrada || scrollY > 10) n = frase.length;
    entrada.value = frase.slice(0, ++n);
    if (n >= frase.length) { clearInterval(t); entrada.value = frase; refazer(); }
  }, 55));
}

// Os pontos correm pelos fios de "Trabalho" quando a seção entra na tela.
new IntersectionObserver(([e]) => e.target.classList.toggle('a-vista', e.isIntersecting), { threshold: .35 }).observe($('#trabalho'));
