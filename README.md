# Portfólio de Arthur Lira

Site em que uma única mensagem, "gastei 30 no mercado", atravessa a página inteira: vira atendimento registrado, gasto, previsão de compras, pedido em uma API e, no fim, o espaço para falar comigo. Dá para trocar a frase na abertura e acompanhar a sua.

Feito com HTML, CSS e JavaScript, sem bibliotecas.

## O que tem

- A mensagem muda de lugar, tamanho e texto conforme a rolagem. O botão **Seguir** leva de parada em parada.
- Contato com cabos: a pessoa escreve e escolhe por onde mandar (WhatsApp, e-mail, LinkedIn ou Instagram).
- Currículo que abre na mesma tela, com opção de baixar o PDF.
- Tema claro e escuro, versão para celular e modo sem animação para quem prefere menos movimento.

## Como abrir

Abra o `index.html` no navegador. Não precisa instalar nada.

## Arquivos

| Arquivo | Para que serve |
| --- | --- |
| `mensagem.js` | A mensagem que atravessa o site e o botão Seguir |
| `contato.js` | Os cabos do contato |
| `curriculo.js` | A folha do currículo |
| `tema.js` | Tema claro e escuro |
| `ferramentas/curriculo.mjs` | Troca o currículo: `node ferramentas/curriculo.mjs "<arquivo.pdf>"` (usa `pdftocairo` e `pdftohtml`) |
| `ferramentas/testar.mjs` | Testes de links, telas, contraste, teclado e temas (usa Playwright) |

© 2026 Arthur Lira. Todos os direitos reservados.
