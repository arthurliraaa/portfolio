// Currículo: o botão clicado cresce até virar a folha; ao fechar, a folha volta a ser o botão.
// Sem JavaScript, ou com Ctrl + clique, o link abre o PDF normalmente.
(() => {
  const folha = $('.curriculo'), dentro = $('.dentro', folha), paginas = $('.paginas', folha), nome = $('.nome', folha);
  let botao = null, ocupado = false;
  if (!folha.showModal) return;
  const carregar = () => $$('img[data-src]', folha).forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });

  // Leva a folha entre o lugar do botão e o lugar dela.
  function crescer(volta) {
    const f = folha.getBoundingClientRect(), b = botao.getBoundingClientRect();
    const lugar = (r, raio) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: raio, margin: 0, right: 'auto', bottom: 'auto' });
    const quadros = [lugar(b, '24px 24px 24px 5px'), lugar(f, getComputedStyle(folha).borderRadius)];
    Object.assign(dentro.style, { width: f.width + 'px', height: f.height + 'px' }); // o conteúdo não se rearruma no caminho
    const op = { duration: volta ? 380 : 560, easing: volta ? 'cubic-bezier(.5,0,.3,1)' : 'cubic-bezier(.2,.9,.2,1)', fill: 'both' };
    nome.animate({ opacity: volta ? [0, 0, 1] : [1, 0, 0] }, { duration: op.duration, fill: 'both' });
    dentro.animate({ opacity: volta ? [1, 0, 0] : [0, 0, 1] }, { duration: op.duration, fill: 'both' });
    // As páginas aparecem de cima para baixo, como saindo da impressora.
    if (!volta) paginas.animate({ clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0 0)'] }, { duration: 700, delay: 240, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'backwards' });
    return folha.animate(volta ? quadros.reverse() : quadros, op).finished;
  }
  const limpar = () => { folha.getAnimations({ subtree: true }).forEach(a => a.cancel()); dentro.removeAttribute('style'); };

  async function abrir(b) {
    if (ocupado || folha.open) return;
    ocupado = true; botao = b; carregar(); nome.textContent = b.textContent;
    folha.classList.remove('fechando', 'perto'); folha.showModal(); paginas.scrollTo(0, 0); paginas.focus({ preventScroll: true });
    if (!calmo.matches) { botao.style.visibility = 'hidden'; await crescer(false).catch(() => {}); limpar(); }
    ocupado = false;
  }
  async function fechar() {
    if (ocupado || !folha.open) return;
    ocupado = true; folha.classList.add('fechando');
    if (!calmo.matches) await crescer(true).catch(() => {});
    botao.style.visibility = ''; folha.close();
  }
  folha.addEventListener('close', () => { limpar(); botao.style.visibility = ''; botao.focus({ preventScroll: true }); ocupado = false; });
  folha.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  folha.addEventListener('click', e => { if (e.target === folha) fechar(); });
  folha.addEventListener('wheel', e => { if (e.target === folha) e.preventDefault(); }, { passive: false }); // o site não rola atrás
  $('.fechar', folha).addEventListener('click', fechar);

  for (const a of $$('a[data-curriculo]')) {
    a.addEventListener('pointerenter', carregar, { once: true });
    a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); abrir(a); });
  }

  // No celular a letra fica pequena: um toque aproxima no ponto tocado, outro afasta.
  paginas.addEventListener('click', e => {
    if (innerWidth > 820 || e.target.closest('a')) return;
    const pg = e.target.closest('.pagina'); if (!pg) return;
    const r = pg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    folha.classList.toggle('perto');
    const n = pg.getBoundingClientRect(), c = paginas.getBoundingClientRect();
    paginas.scrollBy({ left: n.left + n.width * x - c.left - c.width / 2, top: n.top + n.height * y - e.clientY, behavior: 'instant' });
  });
})();
