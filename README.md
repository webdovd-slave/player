# Player de Música

Player de áudio em HTML, CSS e JavaScript puro (sem dependências). O usuário cola o
link de um arquivo `.mp3` e a página toca a música.

## Como usar

Abra o [index.html](index.html) no navegador — não precisa de build nem servidor.

Se preferir servir por HTTP (recomendado, evita restrições de alguns navegadores):

```bash
npx serve .
# ou
python -m http.server 8000
```

Depois cole um link direto de `.mp3` no campo e clique em **Tocar**.

## Funcionalidades

- Tocar qualquer URL `http://` ou `https://` de áudio
- Play/pause, avançar e voltar 10 segundos
- Barra de progresso arrastável com tempo atual e duração
- Controle de volume e mudo (volume é lembrado entre sessões)
- Lista das músicas carregadas, salva no `localStorage`, com reprodução em sequência
- Mensagens de erro específicas (rede, formato não suportado, CORS)
- Atalhos de teclado: `espaço` toca/pausa, `←`/`→` pulam 10s, `M` alterna o mudo

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| [index.html](index.html) | Estrutura da página |
| [style.css](style.css) | Estilos (tema escuro, responsivo) |
| [app.js](app.js) | Lógica do player |

## Limitações

O navegador só consegue tocar um link se o servidor que hospeda o arquivo permitir
acesso de outra origem (cabeçalho CORS) e o link apontar direto para o arquivo de
áudio. Links de páginas do YouTube, Spotify ou de pastas compartilhadas do
Google Drive/Dropbox **não** funcionam — eles devolvem uma página HTML, não um `.mp3`.

## Licença

[MIT](LICENSE).
