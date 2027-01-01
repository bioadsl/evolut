# EVOLUT — Catálogo Digital & E-commerce via WhatsApp

Aplicação web estática completa em **HTML5, CSS3 e JavaScript puro modular (ES Modules)**, sem necessidade de backend ou banco de dados tradicional. Pronta para hospedagem gratuita no **GitHub Pages** (inclusive em subdiretórios `usuario.github.io/repositorio/`).

## Recursos Incluídos

- **Identidade Visual "Universo Atômico & Ácidos Nucleicos":** tema dark profundo (`#04070D` a `#0A0F1C`) com destaques bi-cromáticos em dourado metálico (`#F5B041`, `#D4AF37`, `#FFE082`) e azul elétrico/ciano neon (`#00A8FF`, `#00E5FF`).
- **Fundo Animado Leve em Canvas (`js/dna-bg.js`):** dupla hélice de DNA, anéis moleculares hexagonais dourados e partículas atômicas suaves (pausa automaticamente em segundo plano e respeita `prefers-reduced-motion`).
- **Catálogo Dinâmico via JSON (`data/produtos.json`):** 12 produtos de exemplo com ilustrações vetoriais SVG em `assets/img/`.
- **Busca, Filtros e Ordenação Instantânea:** busca sem acentuação em tempo real, pills de categoria com destaque ciano neon e ordenação por Relevância, Menor Preço, Maior Preço e Maiores Ofertas.
- **Modal de Detalhes do Produto:** foto ampliada, badge, desconto, status de estoque e seletor de quantidade.
- **Carrinho Persistente (`localStorage`):** gaveta lateral deslizante, ajuste `+`/`-`, remoção de itens e cupons de desconto funcionais.
- **Checkout Inteligente via WhatsApp + Comprovante Visual:** formulário rápido com geração automática de comprovante visual, código do pedido, botão para copiar resumo e abertura direta em `https://wa.me/...`.
- **Painel Administrativo (`#admin`):** interface visual protegida por senha simples para cadastrar, editar, duplicar, excluir e importar produtos, com botão **"Exportar produtos.json"** para atualizar o repositório no GitHub sem erros manuais.
- **Responsividade Mobile-First (incluindo telas dobráveis):** layout fluido de `280px` até ultrawide com barra de navegação inferior otimizada para o polegar no mobile.

## Estrutura de Arquivos

```text
evolut/
├── index.html          # Estrutura semântica, SEO, OpenGraph e favicon SVG
├── css/
│   └── style.css       # Paleta, Glassmorphism, layout responsivo e modais
├── js/
│   ├── app.js          # Catálogo, filtros, carrinho, cupons, checkout e #admin
│   └── dna-bg.js       # Animação sutil de dupla hélice de DNA e moléculas
├── data/
│   └── produtos.json   # Base inicial de produtos (12 itens)
├── assets/
│   └── img/            # Ilustrações SVG dos produtos (prod-01.svg a prod-12.svg)
├── evolut-logo.jpeg    # Logomarca oficial exibida no Hero e OpenGraph
└── README.md
```

## Configuração Rápida

Abra o arquivo `js/app.js` e edite o objeto `CONFIG` logo no início:

```js
const CONFIG = {
  storeName: 'EVOLUT',
  // DDI (55) + DDD + Número, apenas dígitos (sem +, espaços ou traços)
  whatsappNumber: '5511999999999',
  // Senha simples do painel #admin
  adminPassword: 'evolut2026',
  productsUrl: './data/produtos.json',
  coupons: {
    EVOLUT10: { type: 'percent', value: 10, minSubtotal: 0, label: '10% OFF' },
    EVOLUT15: { type: 'percent', value: 15, minSubtotal: 500, label: '15% OFF acima de R$ 500' },
    DNAVIP: { type: 'fixed', value: 30, minSubtotal: 200, label: 'R$ 30 OFF acima de R$ 200' },
  },
};
```

> **Nota de Segurança:** como o site é 100% estático (sem backend), a senha do `#admin` serve apenas para evitar acessos acidentais à tela de edição local e **não protege dados sensíveis**. Nunca coloque tokens privados, chaves de API ou informações confidenciais no código front-end.

## Como Atualizar os Produtos pelo Painel `#admin`

1. Acesse a URL da sua vitrine com `#admin` no final (ex.: `https://bioadsl.github.io/evolut/#admin`) ou clique em **Painel Admin** no rodapé.
2. Digite a senha configurada (padrão: `evolut2026`).
3. Cadastre, edite, duplique ou exclua produtos visualmente (as mudanças aparecem na vitrine na hora).
4. Clique em **Exportar produtos.json** para baixar o arquivo atualizado.
5. No GitHub, abra a pasta `data/` e substitua o arquivo `produtos.json` fazendo commit na branch principal.

## Como Publicar Gratuitamente no GitHub Pages

1. Crie um repositório público no GitHub (ex.: `evolut-catalogo`).
2. Envie todos os arquivos deste projeto mantendo a estrutura de pastas (`index.html` na raiz).
3. No repositório, acesse **Settings → Pages**.
4. Em **Build and deployment**, selecione:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` e pasta `/ (root)`
5. Clique em **Save**. Em cerca de 1 minuto seu catálogo estará no ar em `https://bioadsl.github.io/evolut/`.

## Como Testar Localmente

Por usar `fetch('./data/produtos.json')` e ES Modules, abra o projeto via servidor HTTP local (não via `file://`):

- **Com Python:**
  ```bash
  python -m http.server 8000
  ```
  Acesse `http://localhost:8000`.
- **Ou pelo Laragon:** coloque a pasta em `C:\laragon\www\evolut` e acesse `http://localhost/evolut/`.

## Créditos

Quer um sistema para seu negócio? [Conheça a Nexus Studio](https://nexusstudioapps.github.io/nexusstudio/)
