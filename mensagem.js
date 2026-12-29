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
function medir() {
  const passos = $('.passos'), extra = passos.offsetHeight - innerHeight;
  let n = 0;
  for (const d of docas) {
    const topo = d.secao.offsetTop;
    const r = d.el.getBoundingClientRect();
    d.em = d.secao === passos
      ? celular() ? Math.max(topo, r.top + r.height / 2 + scrollY - innerHeight * .5) // no celular a lista rola normalmente
        : topo + extra * (n++ / 3) * .85
      : d.id === 'fim' ? topo : Math.max(topo, r.bottom + scrollY - (celular() ? innerHeight - 84 : innerHeight * .97)); // no celular, espera a doca aparecer acima do botão Seguir
  }
  // voo = trecho de rolagem em que a mensagem viaja. No computador é o caminho todo;
  // no celular é só a chegada, para ela não passar por cima do texto que a pessoa está lendo.
  docas.forEach((d, k) => {
    if (!k) return;
    const caminho = d.em - docas[k - 1].em, dentro = d.em - d.secao.offsetTop;
    d.voo = !celular() ? caminho : Math.min(caminho, d.secao !== passos && dentro > 40 ? Math.min(dentro, innerHeight * .6) : innerHeight * .5);
  });
}

const mistura = (a, b, p) => a + (b - a) * p;
const suave = p => p * p * (3 - 2 * p);
const limite = p => Math.min(1, Math.max(0, p));
const letra = d => { // tamanho do texto cabe sempre na doca
  if (d.id === 'fim') return 28;
  const r = d.el.getBoundingClientRect(), f = falas[d.id], n = f[1].length + (f[2] ? f[2].length + 3 : 0);
  if (d.id === 'mensagem') return parseFloat(getComputedStyle(entrada).fontSize);
  return Math.min(r.height * (f[0] ? .3 : .42), 30, (r.width - 40) / (n * .56));
};

function desenhar() {
  const y = scrollY;
  let i = 0;
  while (i < docas.length - 2 && y >= docas[i + 1].em) i++;
  const a = docas[i], b = docas[i + 1];
  let p = limite(((y - b.em) / b.voo + .92) / .84);
  p = calmo.matches ? Math.round(p) : suave(p);

  const ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect(), s = msg.style;
  const parada = celular() && (p === 0 || p === 1); // parada, rola junto com a página e não treme
  s.position = parada ? 'absolute' : '';
  s.transform = `translate(${mistura(ra.left, rb.left, p)}px,${mistura(ra.top, rb.top, p) + (parada ? y : 0)}px)`;
  s.width = mistura(ra.width, rb.width, p) + 'px';
  s.height = mistura(ra.height, rb.height, p) + 'px';
  s.borderRadius = b.id === 'fim' && p > .97 ? '0' : '';
  s.setProperty('--chegada', b.id === 'fim' ? limite(p * 1.25) * 100 + '%' : '0%'); // no tema escuro a mensagem escurece ao tomar a tela
  s.visibility = i === 0 && p === 0 ? 'hidden' : 'visible';
  $('.m-grande').style.visibility = i === 0 && p === 0 ? '' : 'hidden';

  // O texto é apagado e digitado de novo no ritmo da rolagem.
  const d = p < .5 ? a : b, f = falas[d.id], q = limite(p < .5 ? (.5 - p) / .2 : (p - .5) / .2);
  const corte = t => t.slice(0, Math.ceil(t.length * q));
  rotulo.textContent = q > .6 ? f[0] : '';
  msg.classList.toggle('linha', !!f[2]);
  texto.replaceChildren(...(f[2] ? [f[1], f[2]] : [f[1]]).map(t => Object.assign(document.createElement('span'), { textContent: corte(t) })));
  texto.style.fontSize = mistura(letra(a), letra(b), p) + 'px';

  if (b.id === 'fim') b.secao.classList.toggle('chegou', p > .9);
  const ativo = p < .5 ? a.id : b.id;
  $$('.etapa').forEach((e, n) => e.classList.toggle('ativa', ['recebe', 'entende', 'guarda', 'mostra'][n] === ativo));
  const noTopo = $$('section').find(s => { const r = s.getBoundingClientRect(); return r.top <= 50 && r.bottom > 50; });
  nav.classList.toggle('clara', !!noTopo && noTopo.matches('.fundo,.grana'));
  const embaixo = $$('section').find(s => { const r = s.getBoundingClientRect(); return r.top <= innerHeight - 40 && r.bottom > innerHeight - 40; });
  botaoSeguir.classList.toggle('clara', !!embaixo && embaixo.matches('.fundo,.grana'));
  if (embaixo) botaoSeguir.style.setProperty('--anel', getComputedStyle(embaixo).backgroundColor); // separa o botão do que estiver atrás
  botaoSeguir.classList.toggle('pronto', (i > 0 || p > .5) && !(b.id === 'fim' && p > .3));
  const cor = noTopo && getComputedStyle(noTopo).backgroundColor;
  nav.style.setProperty('--cor', !cor || cor === 'rgba(0, 0, 0, 0)' ? (b.id === 'fim' && p > .97 ? 'var(--fim)' : 'var(--raso)') : cor);
}

let pedido = 0;
const agendar = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; desenhar(); }); };
if (!calmo.matches) document.documentElement.classList.add('animado');
const refazer = () => { falas = ler(entrada.value.trim() || 'gastei 30 no mercado'); medir(); agendar(); };
addEventListener('scroll', agendar, { passive: true });
addEventListener('resize', refazer);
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
