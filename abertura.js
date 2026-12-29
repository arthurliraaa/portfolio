// Tela de carregamento: o balão "digita" até a página ficar pronta e então voa
// até o lugar da mensagem, no começo. Clicar ou apertar uma tecla pula a espera.
window.abertura = new Promise(pronto => {
  const raiz = document.documentElement, tela = document.querySelector('.abertura');
  if (!raiz.classList.contains('abrindo')) { tela.remove(); return pronto(); }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const carregada = new Promise(r => addEventListener('load', r, { once: true }))
    .then(() => document.fonts?.ready);
  const pular = new Promise(r => ['pointerdown', 'keydown', 'wheel'].forEach(e => addEventListener(e, r, { once: true, passive: true })));
  // fica pelo menos 1,4 s (dá tempo de ver) e nunca passa de 4 s
  Promise.race([Promise.all([carregada, espera(1400)]), pular, espera(4000)]).then(() => {
    const bolha = tela.querySelector('.bolha'), alvo = document.querySelector('.m-grande').getBoundingClientRect();
    if (scrollY > 10) tela.style.cssText = 'opacity:0;transition:opacity .3s'; // recarregou no meio da página: só some
    else {
      tela.classList.add('indo');
      const u = Math.min(innerWidth / 1440, innerHeight / 900) * 32, canto = innerWidth <= 820 ? innerWidth / 640 * 32 : u;
      Object.assign(bolha.style, { left: alvo.left + 'px', top: alvo.top + 'px', width: alvo.width + 'px', height: alvo.height + 'px', borderRadius: `${canto}px ${canto}px ${canto}px ${canto * .1875}px` });
      raiz.classList.add('entrou');
    }
    raiz.classList.replace('abrindo', 'voando');
    setTimeout(() => { tela.remove(); raiz.classList.remove('voando'); pronto(); }, 720);
  });
});
