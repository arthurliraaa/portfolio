// Contato: quatro cabos ligam o que a pessoa escreve aos canais do Arthur.
// Passar o mouse balança os cabos; digitar manda pulsos; clicar leva a mensagem pelo cabo e abre o canal.
(() => {
  const secao = $('#contato'), svg = $('.cabos'), oi = $('#oi'), aviso = $('.aviso'), SVG = 'http://www.w3.org/2000/svg';
  const cabos = $$('.canais a').map(a => {
    const fio = svg.appendChild(document.createElementNS(SVG, 'path'));
    fio.setAttribute('pathLength', 1);
    return { a, fio, x: 0, v: 0 }; // x = quanto o cabo está puxado, v = velocidade
  });

  function medirCabos() {
    // offset* ignora as transformações da entrada, então o cabo já nasce no lugar certo.
    const lugar = el => { let x = 0, y = 0, e = el; while (e && e !== svg.parentElement) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
    const c = lugar(oi);
    cabos.forEach((k, i) => {
      const n = lugar(k.a), aoLado = n.x > c.x + c.w;
      k.de = aoLado ? [c.x + c.w, c.y + c.h * (i + 1) / 5] : [c.x + 22, c.y + c.h];
      k.ate = [n.x, n.y + n.h / 2]; k.aoLado = aoLado;
      desenharCabo(k);
    });
  }
  function desenharCabo({ fio, de: [x0, y0], ate: [x1, y1], aoLado, x }) {
    const m = (x1 - x0) * .55;
    fio.setAttribute('d', aoLado
      ? `M${x0} ${y0}C${x0 + m} ${y0 + x} ${x1 - m} ${y1 + x} ${x1} ${y1}`
      : `M${x0} ${y0}C${x0} ${y1 + x} ${x0} ${y1} ${x1} ${y1}`);
  }

  // Mola: o cabo puxado volta ao lugar balançando. Só roda enquanto há movimento.
  let vibrando = 0;
  function vibrar() {
    vibrando = 0; let vivo = false;
    for (const k of cabos) {
      k.v = (k.v - k.x * .09) * .9; k.x += k.v;
      if (Math.abs(k.x) + Math.abs(k.v) > .15) vivo = true; else k.x = k.v = 0;
      desenharCabo(k);
    }
    if (vivo) vibrando = requestAnimationFrame(vibrar);
  }
  const puxar = (k, forca) => { if (calmo.matches) return; k.v += forca; vibrando ||= requestAnimationFrame(vibrar); };

  let antes = null;
  secao.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (antes) for (const k of cabos) {
      const t = (x - k.de[0]) / (k.ate[0] - k.de[0]); if (t < .08 || t > .92) continue;
      const alvo = k.fio.getPointAtLength(k.fio.getTotalLength() * t).y; // altura do cabo perto do mouse
      if ((antes.y - alvo) * (y - alvo) <= 0 && y !== antes.y) puxar(k, Math.max(-16, Math.min(16, (y - antes.y) * .7)));
    }
    antes = { x, y };
  });
  secao.addEventListener('pointerleave', () => { antes = null; });

  const andar = (ms, passo) => new Promise(fim => {
    const t0 = performance.now();
    requestAnimationFrame(function q(t) { const p = Math.min(1, Math.max(0, (t - t0) / ms)); passo(p); p < 1 ? requestAnimationFrame(q) : fim(); });
  });
  function pulso(k, ms = 600) {
    if (calmo.matches) return;
    const b = svg.appendChild(document.createElementNS(SVG, 'circle')), l = k.fio.getTotalLength();
    b.setAttribute('class', 'pulso'); b.setAttribute('r', 7);
    andar(ms, p => { const q = k.fio.getPointAtLength(l * p); b.setAttribute('cx', q.x); b.setAttribute('cy', q.y); }).then(() => b.remove());
  }
  let vez = 0;
  oi.addEventListener('input', () => { const k = cabos[vez++ % cabos.length]; pulso(k); puxar(k, vez % 2 ? 5 : -5); });

  const escolher = k => { svg.classList.toggle('escolhendo', !!k); cabos.forEach(c => c.fio.classList.toggle('escolhido', c === k)); };
  for (const k of cabos) {
    for (const ev of ['pointerenter', 'focus']) k.a.addEventListener(ev, () => { escolher(k); pulso(k, 450); });
    for (const ev of ['pointerleave', 'blur']) k.a.addEventListener(ev, () => escolher(null));
    k.a.addEventListener('click', async e => {
      const nome = k.a.dataset.canal, frase = oi.value.trim();
      let destino = k.a.href;
      if (nome === 'WhatsApp') destino += '?text=' + encodeURIComponent(frase || 'Oi, Arthur! Vi seu portfólio.');
      if (nome === 'E-mail') destino += '?subject=' + encodeURIComponent('Contato pelo portfólio') + (frase ? '&body=' + encodeURIComponent(frase) : '');
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // deixa o navegador abrir do jeito dele
      e.preventDefault();
      if (k.indo) return; k.indo = true;

      let texto = `Abrindo ${nome === 'E-mail' ? 'seu e-mail' : 'o ' + nome}.`;
      if (frase && (nome === 'LinkedIn' || nome === 'Instagram')) { // esses dois não aceitam texto pronto pelo link
        try { await navigator.clipboard.writeText(frase); texto = `Mensagem copiada. É só colar no ${nome}.`; } catch {}
      }
      aviso.textContent = texto;
      if (!calmo.matches) await viajar(k, frase || 'Oi, Arthur!');
      if (nome === 'E-mail') location.href = destino;
      else if (!abrir(destino)) location.href = destino;
      setTimeout(() => { k.a.classList.remove('recebeu'); k.indo = false; }, 500);
    });
  }
  const abrir = url => { const j = window.open(url, '_blank'); if (j) j.opener = null; return j; };

  async function viajar(k, frase) {
    const b = Object.assign(document.createElement('div'), { className: 'viajante', textContent: frase });
    b.setAttribute('aria-hidden', 'true'); document.body.append(b);
    const l = k.fio.getTotalLength(), w = b.offsetWidth, h = b.offsetHeight;
    puxar(k, 14);
    await andar(560, p => {
      const e = suave(p), q = k.fio.getPointAtLength(l * e), r = svg.getBoundingClientRect();
      b.style.transform = `translate(${r.left + q.x - w / 2}px,${r.top + q.y - h / 2}px) scale(${p < .75 ? 1 : 1 - (p - .75) * 3})`;
    });
    b.remove(); k.a.classList.add('recebeu'); puxar(k, -10);
    await new Promise(f => setTimeout(f, 180));
  }

  medirCabos(); addEventListener('resize', medirCabos); addEventListener('load', medirCabos); document.fonts?.ready.then(medirCabos);
})();
