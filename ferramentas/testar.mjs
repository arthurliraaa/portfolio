// Confere os quatro canais, a cópia da mensagem, textos cortados em várias telas e o modo sem animação.
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.HOME + '/Projetos/feira/')('playwright');
const url = 'file://' + process.env.HOME + '/Projetos/portfolio/index.html?parado';
const b = await chromium.launch({ channel: 'chrome' });
let falhas = 0; const ver = (nome, ok, extra = '') => { if (!ok) falhas++; console.log(ok ? 'ok   ' : 'FALHA', nome, extra); };
async function pagina(opcoes) {
  const cx = await b.newContext(opcoes), p = await cx.newPage(); p.erros = [];
  await cx.grantPermissions(['clipboard-read', 'clipboard-write']);
  p.on('pageerror', e => p.erros.push(e.message));
  await p.addInitScript(() => { window.abertos = []; window.open = u => { abertos.push(u); return {}; }; });
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(1500);
  return p;
}
for (const [nome, op] of [['computador', { viewport: { width: 1440, height: 900 } }], ['celular', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['sem animação', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }]]) {
  const p = await pagina(op);
  await p.fill('#oi', 'Oi & bom dia? Vaga #1');
  for (const canal of ['WhatsApp', 'LinkedIn', 'Instagram']) {
    const alvo = p.locator(`[data-canal="${canal}"]`); await (nome === 'celular' ? alvo.tap() : alvo.click()); await p.waitForTimeout(1500);
  }
  const abertos = await p.evaluate(() => abertos);
  ver(nome + ': WhatsApp leva o texto', abertos[0] === 'https://wa.me/5583986512479?text=' + encodeURIComponent('Oi & bom dia? Vaga #1'));
  ver(nome + ': LinkedIn e Instagram', abertos[1] === 'https://www.linkedin.com/in/arthurkarlos/' && abertos[2] === 'https://www.instagram.com/arthur_karlos/' && abertos.length === 3);
  ver(nome + ': mensagem copiada', await p.evaluate(() => navigator.clipboard.readText()) === 'Oi & bom dia? Vaga #1' && (await p.textContent('.aviso')).startsWith('Mensagem copiada'));
  let mail = ''; p.on('request', r => { if (r.url().startsWith('mailto')) mail = r.url(); });
  await p.evaluate(() => { const o = suave; window.__m = document.querySelector('[data-canal="E-mail"]').href; });
  ver(nome + ': e-mail', await p.evaluate(() => __m) === 'mailto:arthurlira1603@gmail.com');
  ver(nome + ': sobras na tela', await p.evaluate(() => !document.querySelector('.viajante,.pulso')));
  ver(nome + ': sem erro', !p.erros.length, p.erros.join());
  await p.context().close();
}
for (const [w, h] of [[1920, 1080], [1366, 650], [1280, 720], [1024, 768], [820, 1180], [390, 664], [360, 640]]) {
  const p = await pagina({ viewport: { width: w, height: h } });
  const r = await p.evaluate(() => {
    const ruim = [], linhas = e => { const r = document.createRange(); r.selectNodeContents(e); return e.matches('h1,h2,p') ? [...r.getClientRects()] : [e.getBoundingClientRect()]; };
    for (const e of document.querySelectorAll('.etapa')) { const d = e.querySelector('dl').getBoundingClientRect(), r = e.getBoundingClientRect(); if (d.bottom > r.bottom + 1) ruim.push('etapa passa ' + Math.round(d.bottom - r.bottom)); }
    if (innerWidth > 820) for (const e of document.querySelectorAll('.fluxos p')) { const s = e.scrollHeight - e.parentElement.clientHeight; if (s > 0) ruim.push('fluxo passa ' + s); }
    for (const e of document.querySelectorAll('.fluxos li>*')) if (e.getBoundingClientRect().right > innerWidth - 18) ruim.push('fluxo sai da margem');
    for (const pal of document.querySelectorAll('.palco')) {
      for (const e of innerWidth > 820 ? pal.children : []) if (e.matches('ol,ul,p') && e.getBoundingClientRect().bottom > pal.getBoundingClientRect().bottom) ruim.push('passa do fim da tela: ' + e.className);
      const f = [...pal.children].filter(e => !e.matches('.doca,.celular,.json,svg,.etapa,.so-leitor')), s = pal.closest('section').dataset.nome;
      for (let i = 0; i < f.length; i++) for (let k = i + 1; k < f.length; k++) for (const a of linhas(f[i])) for (const b of linhas(f[k])) { const dx = Math.min(a.right, b.right) - Math.max(a.left, b.left), dy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (dx > 4 && dy > 6) ruim.push(`${s}: ${f[i].className} x ${f[k].className} ${Math.round(dy)}px`); }
      if (innerWidth > 820 && pal.closest('.passos') && pal.scrollHeight > pal.clientHeight + 2) ruim.push('habilidades passa da tela ' + (pal.scrollHeight - pal.clientHeight));
    }
    if (document.documentElement.scrollWidth > innerWidth) ruim.push('rola de lado');
    return [ruim, document.querySelector('.contato').classList.contains('chegou')];
  });
  ver(`${w}x${h}`, !r[0].length && r[1], JSON.stringify(r)); await p.context().close();
}
{
  const { existsSync, readFileSync } = await import('fs'), raiz = process.env.HOME + '/Projetos/portfolio/';
  const p = await pagina({ viewport: { width: 1440, height: 900 } });
  const cv = await p.evaluate(() => [...document.querySelectorAll('a[href$=".pdf"]')].map(a => a.getAttribute('href')));
  ver('currículo: links para um PDF que existe', cv.length === 3 && cv.every(c => existsSync(raiz + c) && readFileSync(raiz + c).subarray(0, 5).toString() === '%PDF-'));
  await p.context().close();
}
for (const [nome, op] of [['computador', { viewport: { width: 1440, height: 900 } }], ['celular', { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }], ['sem animação', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }]]) {
  const p = await pagina(op), onde = () => p.evaluate(() => Math.round(scrollY));
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(300);
  ver(nome + ': menu cabe na tela', await p.evaluate(() => { const m = $('.marca').getBoundingClientRect(), s = $('.nav span').getBoundingClientRect(); return m.right + 6 <= s.left && $('.tema svg').getBoundingClientRect().right <= innerWidth - 8; }));

  // Seguir passa por todas as paradas, na ordem, e some no fim.
  const lista = await p.evaluate(() => paradas().map(Math.round)), vao = Math.max(...lista.slice(1).map((y, i) => y - lista[i])) / op.viewport.height;
  ver(nome + ': nenhuma parada pula conteúdo', nome !== 'celular' || vao <= 1 + 40 / op.viewport.height, vao.toFixed(2));
  const visitas = [await onde()]; await p.click('[data-seguir]'); await p.waitForTimeout(1350); visitas.push(await onde());
  for (let i = 2; i < lista.length; i++) { await p.click('.seguir'); await p.waitForTimeout(1350); visitas.push(await onde()); }
  ver(nome + ': Seguir para em cada parada', lista.every((x, i) => Math.abs(x - visitas[i]) <= 2), lista + ' | ' + visitas);
  if (nome === 'celular') ver('celular: links com altura para o dedo', await p.evaluate(() => $$('main a,.nav a,button').filter(e => !e.closest('.curriculo') && e.offsetWidth && e.offsetHeight < 42).length === 0));
  ver(nome + ': Seguir some no fim', await p.evaluate(() => !$('.seguir').classList.contains('pronto')));
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(400);

  // Currículo abre na mesma tela, desenha as páginas e devolve o foco.
  const cv = p.locator('#inicio [data-curriculo]'); await cv.click(); await p.waitForTimeout(1300);
  const f = await p.evaluate(() => { const d = $('.curriculo'), r = d.getBoundingClientRect(), i = $$('.pagina img'); return { aberto: d.open, cabe: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, img: i.length > 0 && i.every(x => x.complete && x.naturalWidth > 0), abas: abertos.length, limpo: !$('.dentro').getAttribute('style') }; });
  ver(nome + ': currículo abre na tela', f.aberto && f.cabe && f.img && f.limpo && !f.abas, JSON.stringify(f));
  if (nome === 'celular') { const l = () => p.evaluate(() => $('.pagina').getBoundingClientRect().width); const a = await l(); await p.tap('.pagina img'); const z = await l(); await p.tap('.pagina img'); ver('celular: toque aproxima e afasta', z > a * 1.9 && Math.abs(await l() - a) < 1); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(700);
  const g = await p.evaluate(() => [$('.curriculo').open, document.activeElement === $('#inicio [data-curriculo]'), getComputedStyle($('#inicio [data-curriculo]')).visibility]);
  ver(nome + ': Esc fecha e volta ao botão', !g[0] && g[1] && g[2] === 'visible', g.join());
  await cv.click(); await p.waitForTimeout(1000); await p.click('.fechar'); await p.waitForTimeout(700);
  ver(nome + ': botão Fechar', await p.evaluate(() => !$('.curriculo').open));

  // Tema: troca, continua depois de recarregar.
  const fundo = () => p.evaluate(() => getComputedStyle($('#inicio')).backgroundColor), claro = await fundo();
  await p.click('.tema'); await p.waitForTimeout(900); const escuro = await fundo();
  await p.reload(); await p.waitForTimeout(500);
  ver(nome + ': tema escuro troca e fica guardado', claro !== escuro && await fundo() === escuro && await p.getAttribute('.tema', 'aria-pressed') === 'true');
  ver(nome + ': sem erro no resto', !p.erros.length, p.erros.join());
  await p.context().close();
}
{ // Contraste dos textos nos dois temas (mínimo 4,5; 3 para texto grande).
  for (const colorScheme of ['light', 'dark']) {
    const p = await pagina({ viewport: { width: 1440, height: 900 }, colorScheme });
    const ruins = await p.evaluate(() => {
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
      const luz = ([r, g, b]) => { const f = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const fundoDe = e => { for (; e; e = e.parentElement) { if (e.matches('.fio')) continue; if (e.id === 'contato') return rgb(getComputedStyle(document.documentElement).getPropertyValue('--fim') === '' ? '#FFB61E' : getComputedStyle($('.mensagem')).backgroundColor); const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > 250) return c; } return rgb(getComputedStyle(document.documentElement).backgroundColor); };
      const saida = new Set(), it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (it.nextNode()) {
        const e = it.currentNode.parentElement; if (!it.currentNode.data.trim() || e.closest('script,.so-leitor,.mensagem,.curriculo .nome,.nav')) continue;
        const s = getComputedStyle(e), a = luz(rgb(s.color)), b = luz(fundoDe(e)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
        if (k < (parseFloat(s.fontSize) >= 24 ? 3 : 4.5)) saida.add(it.currentNode.data.trim().slice(0, 24) + ' ' + k.toFixed(1));
      }
      return [...saida];
    });
    ver('contraste ' + (colorScheme === 'dark' ? 'escuro' : 'claro'), !ruins.length, ruins.join(' | ')); await p.context().close();
  }
}
await b.close(); process.exit(falhas ? 1 : 0);
