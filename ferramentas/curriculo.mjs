// Troca o currículo do site: node ferramentas/curriculo.mjs "<arquivo.pdf>"
// Copia o PDF, desenha cada página em img/ e refaz o trecho do index.html, com os links no lugar.
import { execFileSync as rodar } from 'child_process';
import { copyFileSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'fs';
import { fileURLToPath } from 'url';
const raiz = fileURLToPath(new URL('..', import.meta.url)), pdf = raiz + 'curriculo-arthur-lira.pdf';
if (process.argv[2]) copyFileSync(process.argv[2], pdf);

for (const f of readdirSync(raiz + 'img')) if (/^curriculo-\d+\.svg$/.test(f)) rmSync(raiz + 'img/' + f);
const xml = rodar('pdftohtml', ['-xml', '-i', '-stdout', pdf], { encoding: 'utf8' });
const paginas = [...xml.matchAll(/<page number="(\d+)"[^>]*?height="(\d+)" width="(\d+)"[^>]*>([\s\S]*?)<\/page>/g)].map(([, n, h, w, dentro], i, todas) => {
  rodar('pdftocairo', ['-svg', '-f', n, '-l', n, pdf, `${raiz}img/curriculo-${n}.svg`]);
  const pc = (v, t) => (100 * v / t).toFixed(2) + '%';
  const links = [...dentro.matchAll(/<text top="(-?\d+)" left="(-?\d+)" width="(\d+)" height="(\d+)"[^>]*>(.*?)<\/text>/g)].flatMap(([, y, x, lw, lh, t]) => {
    const a = t.match(/<a href="([^"]+)">(.*?)<\/a>/); if (!a || !/[\p{L}\d]/u.test(a[2].replace(/<[^>]+>/g, ''))) return [];
    return `<a href="${a[1]}" target="_blank" rel="noopener" aria-label="${a[2].replace(/<[^>]+>/g, '').trim()}" style="left:${pc(x, w)};top:${pc(y, h)};width:${pc(lw, w)};height:${pc(lh, h)}"></a>`;
  });
  return `    <div class="pagina" style="aspect-ratio:${w}/${h}"><img data-src="img/curriculo-${n}.svg" alt="Página ${n} de ${todas?.length ?? ''} do currículo. O texto completo está no PDF, no botão Baixar.">${links.join('')}</div>`;
});
const total = paginas.length, arq = raiz + 'index.html', html = readFileSync(arq, 'utf8');
const novo = html.replace(/(<!-- curriculo -->\n)[\s\S]*?( *<!-- \/curriculo -->)/, (_, a, b) => a + paginas.join('\n').replace(/de  do/g, `de ${total} do`) + '\n' + b);
if (novo === html && !html.includes(paginas[0]?.slice(0, 60))) throw new Error('Não achei o trecho do currículo no index.html');
writeFileSync(arq, novo); console.log(total, 'páginas,', (novo.match(/class="pagina"[\s\S]*?<\/div>/g) || []).join('').split('<a ').length - 1, 'links');
