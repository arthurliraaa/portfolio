// Tema claro ou escuro. Começa pelo tema do aparelho; a escolha da pessoa fica guardada.
// A troca se abre em círculo a partir do botão.
(() => {
  const raiz = document.documentElement, botao = $('.tema'), sistema = matchMedia('(prefers-color-scheme:dark)');
  const guardado = () => { try { return localStorage.getItem('tema'); } catch { return null; } };
  const usar = t => { raiz.dataset.tema = t; botao.setAttribute('aria-pressed', t === 'escuro'); desenhar(); };
  usar(raiz.dataset.tema || 'claro');
  sistema.addEventListener('change', () => { if (!guardado()) usar(sistema.matches ? 'escuro' : 'claro'); });
  botao.addEventListener('click', () => {
    const novo = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    try { localStorage.setItem('tema', novo); } catch {}
    if (!document.startViewTransition || calmo.matches) return usar(novo);
    const r = botao.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => usar(novo)).ready.then(() => raiz.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  });
})();
