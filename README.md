# 🧬 EVOLUT — Catálogo Digital & Vitrine E-commerce

Vitrine digital de alta conversão com fechamento de pedidos integrado ao **WhatsApp**, desenvolvida em HTML5, CSS3 e JavaScript puro (Vanilla JS) para hospedagem gratuita e instantânea no **GitHub Pages**.

O projeto combina uma experiência de compra fluida com uma identidade visual **Dark Sci-Fi**, inspirada em estruturas moleculares hexagonais douradas e fitas de dupla hélice de ácidos nucleicos em azul neon.

---

## ✨ Funcionalidades

- **Catálogo Dinâmico via JSON:** Carregamento rápido dos produtos a partir de `data/produtos.json`, sem necessidade de banco de dados ou backend.
- **Busca e Filtros em Tempo Real:** Pesquisa instantânea por nome/descrição, filtros por categoria e ordenação por preço ou relevância.
- **Carrinho Persistente (`localStorage`):** Gaveta lateral interativa com controle de quantidades, cálculo automático de subtotal e suporte a cupons de desconto (ex.: `EVOLUT10`).
- **Checkout Inteligente via WhatsApp:** Coleta dados essenciais (nome, cidade/CEP, entrega e pagamento) e gera automaticamente uma mensagem formatada com o resumo completo do pedido direto no WhatsApp do lojista.
- **Painel Admin Gerador de JSON (`#admin`):** Interface visual integrada para cadastrar ou editar produtos e exportar o arquivo `produtos.json` atualizado pronto para commit.
- **Design Responsivo & Mobile-First:** Layout adaptável para smartphones (incluindo telas dobráveis), tablets e desktops, com efeitos de *glassmorphism* e partículas atômicas leves em 60fps.

---

## 🗂️ Estrutura do Projeto

```text
evolut/
├── index.html          # Estrutura principal, SEO e modais
├── css/
│   └── style.css       # Tema dark, variáveis de cor, glassmorphism e responsividade
├── js/
│   ├── app.js          # Lógica do catálogo, filtros, carrinho e link do WhatsApp
│   └── dna-bg.js       # Animação de fundo (partículas atômicas e hélice de DNA)
├── data/
│   └── produtos.json   # Base de dados dos produtos da loja
└── README.md           # Documentação do projeto
```

---

## 🚀 Como Configurar e Publicar no GitHub Pages

1. **Faça um Fork ou Clone** este repositório:
   ```bash
   git clone https://github.com
   ```
2. **Configure o WhatsApp da Loja:**
   Abra o arquivo `js/app.js` e altere a constante do número de atendimento (com DDI + DDD, apenas números):
   ```javascript
   const WHATSAPP_NUMBER = "5561999999999";
   ```
3. **Adicione seus Produtos:**
   Edite diretamente o arquivo `data/produtos.json` ou acesse `index.html#admin` no navegador para usar o gerador visual e baixar o JSON atualizado.
4. **Ative o GitHub Pages:**
   - Acesse **Settings** > **Pages** no seu repositório.
   - Em **Build and deployment**, selecione `Deploy from a branch`.
   - Escolha a branch `main` e a pasta `/ (root)`, depois clique em **Save**.

---

## 🛠️ Tecnologias Utilizadas

- **HTML5 Semântico**
- **CSS3** (Custom Properties, Flexbox, Grid, Glassmorphism)
- **JavaScript ES6+** (Modular, Fetch API, LocalStorage, WhatsApp Deep Linking)
- **HTML5 Canvas / SVG** (Animações moleculares leves)

---

## 📄 Licença

Este projeto está sob a licença MIT. Sinta-se livre para usar, modificar e adaptar para o seu negócio.
