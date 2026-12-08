# Aurum · Gestão Financeira & Patrimônio

Aplicação web de finanças pessoais e carteira multi-classe, com dados 100% locais e um painel analítico completo. O tema padrão é o **Wealth Dark** (grafite profundo e dourado), com alternância para o **Ledger Light** (papel quente e tinta).

## Como executar

```bash
npm install
npm run dev
```

Acesse `http://localhost:5173`.

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

## Principais recursos

- **Visão geral** com patrimônio líquido, receitas, despesas, taxa de poupança, total investido, fluxo de caixa, evolução patrimonial, alocação, categorias e atividade recente.
- **Gastos & fluxo** com CRUD completo de lançamentos, parcelamento automático, recorrência, cartões, faturas, parcelas futuras, busca, filtros e exportação CSV.
- **Orçamento mensal** por categoria, alertas de estouro e gráfico orçado vs. realizado.
- **Investimentos** em renda fixa, LCA, LCI, ações, FIIs e cripto. Inclui aportes, resgates, proventos, dividend yield, evolução da carteira, rentabilidade por classe e cotação USD editável.
- **Gráficos personalizáveis** por seção: ativar/desativar widgets, alternar entre barra, linha, área, rosca e tabela, escolher período e empilhar barras.
- **Backup e dados**: exportação/importação JSON, exportação/importação CSV, restauração dos dados de exemplo e limpeza total.
- **Tema claro/escuro** persistido, layout responsivo e dados de demonstração relativos à data atual.
- **Contas locais** com cadastro/login, senha protegida por PBKDF2 e dados isolados por usuário no navegador.
- **Câmbio ao vivo** com AwesomeAPI, fallback, cache, conversor, radar de moedas e histórico.
- **Versão mobile** com navegação inferior, bottom sheets, listas no lugar de tabelas e safe areas do iOS.
- **PWA instalável** com manifesto, ícones e app shell offline (service worker).

## Stack

- React 19 + TypeScript + Vite
- Recharts
- date-fns
- lucide-react
- Fontes locais Manrope e JetBrains Mono

## Persistência

Tudo fica no `localStorage` do navegador:

- `aurum.users.v1` — contas locais (nome, e-mail e hash da senha)
- `aurum.session.v1` — sessão ativa
- `aurum.finance.v1:<userId>` — lançamentos, orçamentos, carteira, movimentações, histórico e preferências de cada usuário
- `aurum.widgets.v1:<userId>` — configuração dos gráficos por usuário
- `aurum.theme.v1` — tema selecionado
- `aurum.rates.v1` e `aurum.rates.history.v1` — cache das cotações de câmbio

Nenhum dado financeiro é enviado a servidores. Use a área de backup em **Configurações** para guardar uma cópia.

## Mobile e instalação (PWA)

Em telas de até 900px o app passa a usar uma **barra de navegação inferior** com cinco seções e atalho para Configurações no perfil. Modais viram **bottom sheets**, tabelas densas dão lugar a cartões e o layout respeita `safe-area-inset` em iPhones. Os campos usam 16px para evitar o zoom automático do iOS.

O build gera um service worker com o app shell completo, permitindo abrir o app **offline** depois da primeira visita. Em navegadores compatíveis, use **Instalar app / Adicionar à tela de início** para abrir em tela cheia. A instalação exige HTTPS (ou `localhost`); `npm run preview` serve a versão de produção.

## Estrutura

```
src/
  components/    UI, gráficos, modais e layout
  context/       estado financeiro, preferências de widgets e toasts
  data/          dados de demonstração
  lib/           cálculos financeiros, datas, formatação e backup
  pages/         visão geral, gastos, investimentos e configurações
  styles/        base, layout, componentes e páginas
```

Os dados de exemplo são recriados a partir da data atual, com cerca de 12 meses de lançamentos, parcelas futuras, 15 ativos e histórico de proventos.
