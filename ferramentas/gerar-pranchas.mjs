// Gera, a partir do site, as pranchas estáticas que vão para o Figma.
import { createRequire } from 'module'; import fs from 'fs';
const raiz = process.env.HOME + '/Projetos/portfolio/';
const { chromium } = createRequire(process.env.HOME + '/Projetos/feira/')('playwright');
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('file://' + raiz + 'index.html?parado'); await p.waitForTimeout(900);
const css = fs.readFileSync(raiz + 'estilo.css', 'utf8').split('@media')[0].replace(/--u:min\([^;]*\);/, '--u:1px;').replace(/100svh/g, '900px').replace(/100vw/g, '1440px');
const img = n => 'data:image/png;base64,' + fs.readFileSync(raiz + 'img/' + n).toString('base64');
const paradas = await p.evaluate(() => docas.map(d => ({ id: d.id, em: d.em })));
const telas = [], fotos = [], fios = [];
for (const [i, d] of paradas.entries()) {
  await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), d.em); await p.waitForTimeout(400);
  fotos.push((await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'));
  const t = await p.evaluate(({ i, d }) => {
    const doca = docas[i], s = doca.secao.cloneNode(true), palco = s.querySelector('.palco');
    const ro = doca.secao.querySelector('.palco').getBoundingClientRect(), r = doca.el.getBoundingClientRect();
    s.querySelectorAll('[data-doca],.so-leitor').forEach(e => e.remove());
    s.querySelectorAll('.etapa').forEach((e, n) => e.classList.toggle('ativa', n === ['recebe', 'entende', 'guarda', 'mostra'].indexOf(d.id)));
    s.querySelectorAll('input').forEach(e => { const n = document.createElement('div'); n.className = 'campo-texto'; n.textContent = e.placeholder; e.replaceWith(n); });
    const cor = d.id === 'fim' ? 'contato' : '', f = falas[d.id];
    const px = d.id === 'mensagem' ? 60 : letra(doca);
    const m = d.id === 'fim' ? '' : `<div class="mensagem ${f[2] ? 'linha' : ''}" id="mensagem" style="position:absolute;visibility:visible;transform:none;left:${r.left - ro.left}px;top:${r.top - ro.top}px;width:${r.width}px;height:${r.height}px;${d.id === 'mensagem' ? 'padding:0 36px' : ''}">${f[0] ? `<small>${f[0]}</small>` : ''}<b style="font-size:${px}px"><span>${f[1]}</span>${f[2] ? `<span>${f[2]}</span>` : ''}</b></div>`;
    palco.insertAdjacentHTML('beforeend', m);
    if (d.id === 'fim') palco.insertAdjacentHTML('afterbegin', '<div class="mensagem" id="mensagem" style="position:absolute;visibility:visible;z-index:0;left:0;top:0;width:1440px;height:900px;border-radius:0"></div>');
    const claro = s.matches('.fundo,.grana') ? 'clara' : '';
    palco.insertAdjacentHTML('beforeend', `<div class="nav ${claro}" id="navegacao" style="position:absolute;left:64px;top:22px;width:1312px;height:50px;padding:0;margin:0;background:none">${document.querySelector('.nav').innerHTML}</div>`);
    return { classe: s.className.replace('passos', '') + ' ' + cor, nome: s.dataset.nome + (['recebe', 'entende', 'guarda', 'mostra'].includes(d.id) ? ', ' + d.id : ''), dentro: palco.outerHTML };
  }, { i, d });
  t.dentro = t.dentro.replace('img/grana-leve.png', img('grana-leve.png')).replace('img/listai.png', img('listai.png'));
  telas.push(t);
}
const cabeca = extra => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@500;700&family=Instrument+Sans:wght@400;600&family=Spline+Sans+Mono&display=swap"><style>${css}
html,body{background:#fff}.prancha{position:relative;overflow:hidden}.tela{width:1440px;height:900px;min-height:0;margin-bottom:120px}.contato{background:var(--manga)}.contato .palco>*{z-index:1}.campo-texto{flex:1;font:500 28px/1.3 Gabarito;color:#4A6A71}${extra}</style></head><body>`;
const secao = (t, c = '') => `<section class="prancha tela ${t.classe} ${c}" id="${t.nome}" aria-label="${t.nome}" data-name="${t.nome}">${t.dentro}</section>`;

fs.mkdirSync(raiz + 'figma', { recursive: true });
fs.writeFileSync(raiz + 'figma/3-telas.html', cabeca('') + telas.map(t => secao(t)).join('\n') + '</body></html>');

// Wireframes: mesma estrutura, sem cor nem imagem; parágrafos viram barras.
const usar = telas.filter((t, i) => ![6, 7, 8].includes(i));
const fio = t => t.dentro.replace(/<img[^>]*>/g, '<div class="x">tela do app</div>')
  .replace(/<p class="(destaque|corpo)"([^>]*)>([\s\S]*?)<\/p>/g, (_, c, a, x) => `<div class="barras"${a}>${'<i></i>'.repeat(Math.ceil(x.length / (c === 'corpo' ? 62 : 48)))}</div>`)
  .replace(/<pre([^>]*)>[\s\S]*?<\/pre>/g, '<div$1>exemplo de pedido</div>');
fs.writeFileSync(raiz + 'figma/2-wireframes.html', cabeca(`
.fio,.fio *{color:#4C585C!important}.fio{background:#F4F5F5!important}.fio .botao,.fio .celular,.fio .json,.fio .campo,.fio .etapa{background:#D3D8DA!important}
.fio.contato .mensagem{border:0!important;background:#F4F5F5!important}.fio:not(.contato) .mensagem{background:#fff!important;border:3px dashed #4C585C}.fio .x{height:814px;display:grid;place-items:center}.fio .json{font-family:"Instrument Sans"}
.fio .barras{height:auto!important}.fio .barras i{display:block;height:14px;margin-bottom:14px;background:#D3D8DA;border-radius:7px}.fio .barras i:last-child{width:62%}`)
  + usar.map(t => secao({ ...t, nome: 'Wireframe ' + t.nome.split(', recebe')[0], dentro: fio(t) }, 'fio')).join('\n') + '</body></html>');

const legenda = ['Hero|A frase no título, pronta para ser trocada', 'Sobre|Vira chamado registrado', 'Grana Leve|Vira um gasto lançado', 'Listaí|Vira previsão da feira', 'Baozi Store|Vira resposta da API', 'Habilidades|Passa por quatro etapas', '', '', '', 'Contato|Cresce e vira a tela inteira'];
const fita = legenda.map((l, i) => l && `<div><img alt="" src="data:image/jpeg;base64,${fotos[i]}"><h3>${l.split('|')[0]}</h3><p>${l.split('|')[1]}</p></div>`).join('');
const refs = [
 ['Bruno Simon', 'awwwards.com/sites/brunos-portfolio', 'Site do Dia no Awwwards em 21/01/2026. Um objeto só (o carro) conduz a visita. Aqui, quem conduz é a mensagem.'],
 ['Stas Bondar ’25', 'tympanus.net/codrops/2025/03/25/stas-bondar-25-the-code-techniques-behind-a-next-level-portfolio', 'Texto que reage à rolagem e miniatura que se transforma na página do projeto. Veio daí a ideia de um elemento que muda de forma sem sumir.'],
 ['Brandon Yasin', 'tympanus.net/codrops/2026/11/04/brandon-yasin-portfolio', 'Site do Dia no Awwwards, segundo o artigo. O fundo muda de cor e dá clima. Aqui, cada seção tem uma cor cheia.'],
 ['Corentin Bernadou', 'tympanus.net/codrops/2026/03/05/inside-corentin-bernadous-portfolio-swiss-inspired-layouts-webgl-geometry-and-thoughtful-motion', 'Grade suíça e paleta bem curta. Aproveitados o alinhamento firme e uma cor de destaque com função única.'],
 ['Joffrey Spitzer', 'tympanus.net/codrops/2026/02/18/joffrey-spitzer-portfolio-a-minimalist-astro-gsap-build-with-reveals-flip-transitions-and-subtle-motion', 'Movimento contido e ligado à rolagem. Serviu de limite: uma animação forte, o resto quieto.'],
].map(r => `<div><h3>${r[0]}</h3><p>${r[2]}</p><a href="https://${r[1]}">${r[1].split('/').slice(0, 2).join('/')}</a></div>`).join('');
fs.writeFileSync(raiz + 'figma/1-overview.html', cabeca('') + fs.readFileSync(raiz + 'ferramentas/visao-geral.html', 'utf8').replace('FITA', () => fita).replace('REFS', () => refs) + '</body></html>');

for (const n of ['1-overview', '2-wireframes', '3-telas']) {
  await p.goto('file://' + raiz + `figma/${n}.html`); await p.waitForTimeout(600);
  await p.screenshot({ path: `/tmp/${n}.png`, fullPage: true });
}
await b.close();
