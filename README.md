# Zion System — app instalável para celular (PWA)

App de bolso da **Garcia Rações**, que se instala na tela inicial do celular (PWA).

**Abrir e instalar:** https://efsosud-rgb.github.io/zion-system-app/

- PDV com busca por nome ou código, venda a granel por kg (pesos rápidos 250 g / 500 g / 1 kg / 2,5 kg / 5 kg / 10 kg), preço manual, desconto, multi-pagamento (Dinheiro, Pix, Crédito, Débito, Fiado), pausar e retomar venda, cupom ao finalizar.
- Dashboard com vendas do dia e alertas de estoque baixo; Estoque, Produtos, Vendas, Clientes.
- Financeiro básico (DRE e fluxo de caixa), Fidelidade (1 ponto a cada R$ 10, 100 pontos = R$ 5,00) e promoções.
- Sincronização com a loja (Supabase + Cloudflare Worker): sem credenciais, o app funciona 100% local e offline.
- Funciona sem internet depois da primeira visita.
- Dados de demonstração: admin / 1234 · gerente / 2345 · caixa / 3456 · estoquista / 4567, com troca obrigatória de PIN no primeiro acesso.

## Como instalar no celular

- **Android (Chrome):** abra o link, toque em **Instalar** (ou no menu ⋮ › **Instalar app**).
- **iPhone (Safari):** abra o link, toque em **Compartilhar** › **Adicionar à Tela de Início**.

## Desenvolvimento

Não há etapa de build: os arquivos do repositório são o app. Precisa do Node 22 ou mais novo.

```bash
npm test          # testes
npm run servir    # abre o app em http://localhost:8080/
npm run sw        # depois de mudar qualquer arquivo publicado
npm run site      # monta em _site/ só o que vai para o ar
```

Cada envio para a branch `main` roda os testes no GitHub Actions e, se passarem, publica no GitHub Pages (`.github/workflows/publicar.yml`). Pull requests só rodam os testes. As regras para quem mexe no código (pessoas e IAs) estão em [AGENTS.md](AGENTS.md).

## Estrutura

| Pasta/arquivo | O que tem |
|---|---|
| `index.html`, `manifest.webmanifest`, `sw.js` | Página, dados de instalação e o service worker (uso sem internet) |
| `css/estilo.css` | Estilos nas cores da Garcia Rações (marrom, dourado, creme) |
| `js/dinheiro.js`, `js/venda.js`, `js/dados.js` | Dinheiro em centavos, regras da venda e dados de demonstração |
| `js/app.js` | Interface: login, PDV, estoque, vendas, financeiro, sincronização |
| `icon-192.png`, `icon-512.png` | Ícones do app (Chow Chow dourado) |
| `testes/` | Testes automáticos (`node --test`) |
| `ferramentas/` | Atualização do service worker, montagem do site e servidor local |

## Limites honestos

- Os dados ficam só no aparelho (localStorage, chave `zion-system:v1`): é a versão de demonstração para o celular. A sincronização de verdade com o PC da loja depende das credenciais do Supabase e do Cloudflare, configuradas na tela Sincronização.
- A NFC-e é de demonstração, sem valor fiscal. Para emitir de verdade, o PC da loja precisa do certificado digital A1 e da homologação na SEFAZ.
- O PIN de demonstração fica guardado no aparelho — troque-o no primeiro acesso e não use este app como único controle da loja: o sistema oficial é o `ZionSystem.exe` do PC.
