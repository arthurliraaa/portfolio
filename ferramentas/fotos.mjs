// Fotografa cada parada e o meio de cada passagem.
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.HOME + '/Projetos/feira/')('playwright');
const [,, saida, w = 1440, h = 900] = process.argv;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: +w, height: +h }, colorScheme: process.argv[5] === 'escuro' ? 'dark' : 'light' });
const erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => m.type() === 'error' && erros.push(m.text()));
await p.goto('file://' + process.env.HOME + '/Projetos/portfolio/index.html?parado'); await p.waitForTimeout(800);
const em = await p.evaluate(() => docas.map(d => d.em));
for (let i = 0; i < em.length; i++) for (const f of i < em.length - 1 ? [0, .5] : [0]) {
  await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), em[i] + f * ((em[i + 1] ?? 0) - em[i]));
  await p.waitForTimeout(i === em.length - 1 ? 1600 : 450);
  await p.screenshot({ path: `${saida}/${String(i).padStart(2, '0')}${f ? 'm' : 'a'}.png` });
}
console.log({ erros, larguraSobra: await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) });
await b.close();
