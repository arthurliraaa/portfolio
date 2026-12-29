// Converte cada prancha em SVG com texto editável e camadas nomeadas, para arrastar ao Figma.
import { createRequire } from 'module'; import fs from 'fs';
const raiz = process.env.HOME + '/Projetos/portfolio/figma/';
const { chromium } = createRequire(process.env.HOME + '/Projetos/feira/')('playwright');
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const n of ['1-overview', '2-wireframes', '3-telas']) {
  await p.goto(`file://${raiz}${n}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const saidas = await p.evaluate(() => {
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const pincel = document.createElement('canvas').getContext('2d');
    return [...document.querySelectorAll('.prancha')].map(raiz => {
      const o = raiz.getBoundingClientRect(); let cortes = 0;
      const X = v => +(v - o.left).toFixed(2), Y = v => +(v - o.top).toFixed(2);
      const forma = (r, c) => { // retângulo com cantos independentes
        const m = Math.min(r.width, r.height) / 2, q = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => Math.min(m, parseFloat(c[`border${k}Radius`]) || 0));
        const x = X(r.left), y = Y(r.top), w = r.width, h = r.height, [a, d, e, f] = q;
        return `M${x + a} ${y}H${x + w - d}${d ? `A${d} ${d} 0 0 1 ${x + w} ${y + d}` : ''}V${y + h - e}${e ? `A${e} ${e} 0 0 1 ${x + w - e} ${y + h}` : ''}H${x + f}${f ? `A${f} ${f} 0 0 1 ${x} ${y + h - f}` : ''}V${y + a}${a ? `A${a} ${a} 0 0 1 ${x + a} ${y}` : ''}Z`;
      };
      const linhas = no => {
        const c = getComputedStyle(no.parentElement), t = no.data, r = document.createRange(), l = [];
        for (let i = 0; i < t.length; i++) {
          r.setStart(no, i); r.setEnd(no, i + 1); const q = r.getClientRects()[0];
          if (!q || !q.width || t[i] === '\n') continue;
          const u = l.at(-1);
          if (u && Math.abs(u.top - q.top) < 3) u.t += t[i]; else l.push({ top: q.top, left: q.left, t: t[i] });
        }
        pincel.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
        const sobe = pincel.measureText('x').fontBoundingBoxAscent, fam = c.fontFamily.split(',')[0].replace(/"/g, '');
        const sub = no.parentElement.closest('a') && getComputedStyle(no.parentElement.closest('a')).textDecorationLine === 'underline';
        return l.filter(u => u.t.trim()).map(u => `<text xml:space="preserve" x="${X(u.left)}" y="${Y(u.top + sobe)}" fill="${c.color}" font-family="${fam}" font-size="${parseFloat(c.fontSize)}" font-weight="${c.fontWeight}"${parseFloat(c.letterSpacing) ? ` letter-spacing="${parseFloat(c.letterSpacing)}"` : ''}${sub ? ' text-decoration="underline"' : ''}>${esc(u.t.trimEnd())}</text>`).join('');
      };
      const andar = e => {
        if (e.nodeType === 3) return e.data.trim() ? linhas(e) : '';
        if (e.nodeType !== 1 || ['STYLE', 'SCRIPT'].includes(e.tagName)) return '';
        const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (c.display === 'none' || !r.width) return '';
        let s = '';
        const bw = parseFloat(c.borderTopWidth) || 0, cheio = c.backgroundColor !== 'rgba(0, 0, 0, 0)';
        if (cheio || bw) s += `<path d="${forma(r, c)}" fill="${cheio ? c.backgroundColor : 'none'}"${bw ? ` stroke="${c.borderTopColor}" stroke-width="${bw}" stroke-dasharray="10 8"` : ''}/>`;
        if (e.tagName === 'IMG') { const id = 'corte' + cortes++; s += `<clipPath id="${id}"><path d="${forma(r, c)}"/></clipPath><image clip-path="url(#${id})" x="${X(r.left)}" y="${Y(r.top)}" width="${r.width}" height="${r.height}" preserveAspectRatio="none" href="${e.src}" xlink:href="${e.src}"/>`; }
        const filhos = [...e.childNodes].map(andar).join('');
        const nome = e.id && e !== raiz ? e.id : { H1: 'titulo', H2: 'titulo', NAV: 'navegacao' }[e.tagName] || (typeof e.className === 'string' && e.className.split(' ')[0]);
        return filhos || s ? (nome && e !== raiz ? `<g id="${esc(nome)}">${s}${filhos}</g>` : s + filhos) : '';
      };
      return { nome: raiz.dataset.name || raiz.dataset.nome, svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${o.width}" height="${Math.ceil(o.height)}" viewBox="0 0 ${o.width} ${Math.ceil(o.height)}">${andar(raiz)}</svg>` };
    });
  });
  const pasta = `${raiz}${n}/`; fs.rmSync(pasta, { recursive: true, force: true }); fs.mkdirSync(pasta);
  const letras = { recebe: 'a', entende: 'b', guarda: 'c', mostra: 'd' };
  for (const s of saidas) {
    const nome = s.nome.replace(/^06 (.*), (\w+)$/, (_, a, e) => `06${letras[e]} ${a}, ${e}`);
    fs.writeFileSync(`${pasta}${nome}.svg`, s.svg);
    await p.setViewportSize({ width: 1440, height: 900 });
  }
}
await b.close();
