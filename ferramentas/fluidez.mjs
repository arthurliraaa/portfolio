// Mede a rolagem no celular (processador 6x mais lento): trabalho por quadro e tremor do balão.
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.HOME + '/Projetos/feira/')('playwright');
const b = await chromium.launch({ channel: 'chrome' });
const cx = await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), p = await cx.newPage();
const erros = []; p.on('pageerror', e => erros.push(e.message));
await p.goto('file://' + process.env.HOME + '/Projetos/portfolio/index.html?parado'); await p.waitForTimeout(800);
const c = await cx.newCDPSession(p); await c.send('Performance.enable'); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 });
const ler = async () => Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
const antes = await ler();
const r = await p.evaluate(() => new Promise(fim => {
  const max = document.documentElement.scrollHeight - innerHeight, t0 = performance.now(), q = []; let ult = t0;
  (function passo(t) { q.push(t - ult); ult = t; const y = (t - t0) * .9; scrollTo({ top: Math.min(y, max), behavior: 'instant' }); y < max ? requestAnimationFrame(passo) : fim({ quadros: q.length, lentos: q.filter(x => x > 25).length, pior: Math.round(Math.max(...q)) }); })(t0);
}));
const depois = await ler(), por = k => +((depois[k] - antes[k]) * 1000 / r.quadros).toFixed(2);
console.log({ ...r, script: por('ScriptDuration'), layout: por('LayoutDuration'), estilo: por('RecalcStyleDuration'), tarefa: por('TaskDuration'), layoutsPorQuadro: +((depois.LayoutCount - antes.LayoutCount) / r.quadros).toFixed(2) });
// A barra de endereço some: só a altura muda. As paradas não podem sair do lugar, e o fim precisa chegar.
await c.send('Emulation.setCPUThrottlingRate', { rate: 1 });
const em = () => p.evaluate(() => typeof docas === 'undefined' ? null : docas.map(d => Math.round(d.em)).join());
const e1 = await em(); await p.evaluate(() => { Object.defineProperty(window, 'innerHeight', { value: 724, configurable: true }); dispatchEvent(new Event('resize')); }); await p.waitForTimeout(300); const e2 = await em();
console.log(e1 === e2 ? 'ok   ' : 'FALHA', 'barra de endereço não muda o trajeto', e1 === e2 ? '' : e1 + ' / ' + e2);
await p.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })); await p.waitForTimeout(1200);
await p.evaluate(() => { delete window.innerHeight; });
console.log(await p.evaluate(() => document.querySelector('.contato').classList.contains('chegou')) ? 'ok   ' : 'FALHA', 'mensagem chega ao contato'); console.log('erros', erros);
await b.close();
