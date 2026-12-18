# Zion System — app instalável para celular (PWA)

App instalável da **Garcia Rações**, hospedado no GitHub Pages:
**https://efsosud-rgb.github.io/zion-system-app/**

## Por que este projeto existe

O PWA anterior era servido com o service worker dentro de `assets/`,
fora do escopo da página — por isso o Chrome não mostrava "Instalar app"
nem "Adicionar à tela inicial". Aqui o `manifest.webmanifest` e o `sw.js`
ficam na **raiz** do site, então o Chrome reconhece o app como instalável.

## Arquivos

- `index.html` — abre o Zion System (iframe em tela cheia para o app
  mobile atual) e avisa quando o link abre dentro do WhatsApp/Facebook/
  Instagram, orientando a abrir no Chrome/Safari para instalar.
- `manifest.webmanifest` — nome "Zion System", ícone e cores da loja.
- `sw.js` — service worker na raiz; guarda o shell em cache para abrir
  offline e satisfazer o critério de instalabilidade do Chrome.
- `icon-192.png` / `icon-512.png` — ícone do app (Chow Chow dourado).

## Limite honesto

O sistema em si continua hospedado no link do Muse; esta página é o
invólucro instalável. Se o iframe for bloqueado pelo navegador, a página
mostra um botão grande "Abrir o Zion System" que abre o app direto.
