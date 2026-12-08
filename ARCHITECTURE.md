# Arquitetura — Aurum

> Documento gerado a partir do grafo de conhecimento do GitNexus.
> Repositório: `aurum` · Índice: `2026-12-03T02:50:24Z` · 53 arquivos · 1.271 símbolos · 111 fluxos de execução · 25 comunidades (8 áreas exibidas).

## Visão geral

O Aurum é uma SPA (single-page application) de finanças pessoais e carteira multi-classe, **local-first**: não existe backend, API ou banco de dados remoto. Todo o estado financeiro vive no navegador e é persistido em `localStorage`.

A arquitetura é em camadas, com estado global baseado em React Context + `useReducer`:

1. **Entrada** — `index.html` carrega `src/main.tsx`, que monta `<App />` em `StrictMode`.
2. **Provedores** — `FinanceProvider`, `WidgetProvider` e `ToastProvider` envolvem a aplicação e concentram estado, preferências e feedback.
3. **Shell de aplicação** — `AppShell` controla tema, página ativa, sidebar mobile e modais globais.
4. **Páginas** — quatro telas de feature: visão geral, gastos, investimentos e configurações.
5. **Componentes de feature** — gráficos, modais, layout e kit de UI.
6. **Domínio** — funções puras de cálculo financeiro, datas, formatação e backup/importação.
7. **Dados e configuração** — tipos, catálogos (categorias, classes de investimento, widgets) e seed de demonstração.
8. **Persistência** — três chaves de `localStorage` (`aurum.finance.v1`, `aurum.theme.v1`, `aurum.widgets.v1`).

Principais características:

- **Sem servidor**: nenhum dado financeiro sai do dispositivo.
- **Cálculo derivado, não armazenado**: patrimônio, caixa disponível, alocação e métricas são recalculados a partir de transações, investimentos e movimentações.
- **Estado previsível**: mutações passam por um reducer com ações explícitas.
- **UI orientada a configuração**: os gráficos são definidos em `config.ts` e personalizados por `WidgetContext`.
- **Build estático**: `tsc -b && vite build`, com Recharts para visualização e date-fns para datas.

## Diagrama de arquitetura

```mermaid
flowchart TB
  subgraph Entry["Entrada"]
    HTML["index.html"]
    MAIN["src/main.tsx"]
    APP["App"]
  end

  subgraph Providers["Provedores de estado"]
    FP["FinanceProvider<br/>useReducer + contexto"]
    WP["WidgetProvider<br/>preferências de gráficos"]
    TP["ToastProvider<br/>notificações"]
  end

  subgraph Shell["Shell da aplicação"]
    SHELL["AppShell<br/>tema · página · modais"]
    SIDEBAR["Sidebar"]
    TOPBAR["Topbar"]
    DRAWER["CustomizeDrawer"]
    TXMODAL["TransactionModal"]
  end

  subgraph Pages["Páginas"]
    OVERVIEW["OverviewPage"]
    EXPENSES["ExpensesPage"]
    INVEST["InvestmentsPage"]
    SETTINGS["SettingsPage"]
  end

  subgraph Features["Componentes de feature"]
    CHARTS["Charts<br/>ChartWidget · FinancialChart<br/>PerformanceChart · ChartTooltip"]
    MODALS["Modals<br/>Investment · Movement<br/>Budget · UsdRate"]
    UIKIT["UI kit<br/>Button · Field · Modal<br/>KpiCard · Badges · Toast"]
  end

  subgraph Domain["Domínio (funções puras)"]
    FIN["lib/finance.ts<br/>cálculos e agregações"]
    DATES["lib/dates.ts<br/>períodos e datas"]
    FORMAT["lib/format.ts<br/>moeda · número · percentual"]
    BACKUP["lib/backup.ts<br/>JSON · CSV · parsing"]
  end

  subgraph DataLayer["Dados e configuração"]
    CONFIG["config.ts<br/>catálogos e widgets"]
    TYPES["types.ts<br/>contratos de dados"]
    SEED["data/seed.ts<br/>dados de demonstração"]
  end

  subgraph Storage["Persistência local"]
    LS[("localStorage<br/>aurum.finance.v1<br/>aurum.theme.v1<br/>aurum.widgets.v1")]
  end

  HTML --> MAIN --> APP
  APP --> FP
  FP --> WP --> TP --> SHELL
  SHELL --> SIDEBAR
  SHELL --> TOPBAR
  SHELL --> OVERVIEW
  SHELL --> EXPENSES
  SHELL --> INVEST
  SHELL --> SETTINGS
  SHELL --> DRAWER
  SHELL --> TXMODAL

  OVERVIEW --> CHARTS
  EXPENSES --> CHARTS
  INVEST --> CHARTS
  EXPENSES --> MODALS
  INVEST --> MODALS

  CHARTS --> UIKIT
  MODALS --> UIKIT
  SIDEBAR --> UIKIT
  TOPBAR --> UIKIT

  OVERVIEW --> FIN
  EXPENSES --> FIN
  INVEST --> FIN
  SETTINGS --> BACKUP
  TOPBAR --> FIN
  TOPBAR --> DATES

  FIN --> DATES
  FIN --> FORMAT
  FIN --> CONFIG
  FIN --> TYPES
  DATES --> TYPES
  BACKUP --> DATES
  BACKUP --> FIN
  BACKUP --> FORMAT
  SEED --> FIN
  SEED --> DATES
  SEED --> CONFIG

  FP --> FIN
  FP --> SEED
  FP --> LS
  WP --> CONFIG
  WP --> LS
  SHELL -->|"tema"| LS
  SETTINGS -->|"backup / restauração"| BACKUP

  classDef store fill:#1f2937,stroke:#f0b429,color:#fff;
  class LS store;
```

## Áreas funcionais

O GitNexus detecta áreas por agrupamento (Leiden) sobre o grafo de símbolos. Os nomes são heurísticos e **não correspondem 1:1 às pastas**.

| Área | Símbolos | Coesão | Responsabilidade real |
| --- | ---: | ---: | --- |
| **Pages** | 100 | 69% | Páginas de feature e as funções de domínio que elas mais consomem (orçamento, períodos, agregações). |
| **Ui** | 73 | 67% | `App`, shell, layout, modais e componentes básicos de interface. |
| **Context** | 16 | 69% | Provedores (`FinanceContext`, `WidgetContext`), reducer, sincronização do histórico e totais derivados. |
| **Data** | 14 | 87% | `loadInitialData` e o seed de demonstração (`createSeedData`, `buildTransactions`, `buildInvestments`, `buildMovements`). É a área mais coesa do projeto. |
| **Charts** | 14 | 61% | `ChartWidget`, `FinancialChart`, `PerformanceChart`, tooltip, tabela e personalização de widgets. |
| **Modals** | 13 | 61% | Formulários de transação, investimento, movimentação e orçamento, com validação e normalização. |
| **Cluster_17** | 8 | 65% | Exportação/backup: JSON, CSV de transações e de investimentos, download e parsing de datas. |
| **Cluster_19** | 6 | 53% | Formatação de datas e labels (`formatDate`, `formatDateLong`, `currentDateLabel`). |

### Mapa de pastas

```
src/
  App.tsx              shell da aplicação, tema e navegação
  main.tsx             bootstrap do React
  config.ts            catálogos, chaves de storage e definições de widgets
  types.ts             contratos TypeScript de todo o domínio
  components/
    charts/            widgets, gráficos Recharts e drawer de personalização
    layout/            Sidebar e Topbar
    modals/            formulários de transação, investimento, movimentação, orçamento e USD
    ui/                kit visual reutilizável
  context/             FinanceContext (estado) e WidgetContext (preferências)
  data/seed.ts         gerador de dados de demonstração relativos à data atual
  lib/                 finance, dates, format, backup
  pages/               Overview, Expenses, Investments, Settings
  styles/              base, layout, components, pages
```

## Fluxos de execução principais

Os cinco fluxos mais relevantes retornados pelo grafo, com a trilha completa de chamadas:

### 1. `App → Sum` (6 passos, cross-community)

Mostra como o shell chega ao cálculo de orçamento exibido na Topbar.

| Passo | Símbolo | Arquivo |
| ---: | --- | --- |
| 1 | `App` | `src/App.tsx` |
| 2 | `AppShell` | `src/App.tsx` |
| 3 | `Topbar` | `src/components/layout/Topbar.tsx` |
| 4 | `buildAlerts` | `src/components/layout/Topbar.tsx` |
| 5 | `getBudgetProgress` | `src/lib/finance.ts` |
| 6 | `sum` | `src/lib/finance.ts` |

**Leitura arquitetural:** a Topbar não guarda estado financeiro; ela consome o contexto e delega a regra de negócio ao domínio (`getBudgetProgress`), que por sua vez usa o utilitário puro `sum`.

### 2. `LoadInitialData → FormatNumberQty` (6 passos, cross-community)

Fluxo de inicialização: do storage/seed até a formatação de quantidade de ativos.

| Passo | Símbolo | Arquivo |
| ---: | --- | --- |
| 1 | `loadInitialData` | `src/context/FinanceContext.tsx` |
| 2 | `createSeedData` | `src/data/seed.ts` |
| 3 | `buildPortfolioHistory` | `src/data/seed.ts` |
| 4 | `getPortfolioTotals` | `src/lib/finance.ts` |
| 5 | `getInvestmentMetrics` | `src/lib/finance.ts` |
| 6 | `formatNumberQty` | `src/lib/finance.ts` |

**Leitura arquitetural:** quando não há dados válidos no `localStorage`, o provider cai no seed; o seed constrói o histórico da carteira e reutiliza os mesmos cálculos do domínio usados em produção. Não há caminho de dados separado para demonstração.

### 3. `LoadInitialData → Sum` (5 passos, cross-community)

| Passo | Símbolo | Arquivo |
| ---: | --- | --- |
| 1 | `loadInitialData` | `src/context/FinanceContext.tsx` |
| 2 | `createSeedData` | `src/data/seed.ts` |
| 3 | `buildPortfolioHistory` | `src/data/seed.ts` |
| 4 | `getPortfolioTotals` | `src/lib/finance.ts` |
| 5 | `sum` | `src/lib/finance.ts` |

**Leitura arquitetural:** confirma que a agregação de carteira é composta por funções puras e reutilizáveis, sem dependência de React.

### 4. `App → LogoMark` (5 passos, cross-community)

| Passo | Símbolo | Arquivo |
| ---: | --- | --- |
| 1 | `App` | `src/App.tsx` |
| 2 | `AppShell` | `src/App.tsx` |
| 3 | `Sidebar` | `src/components/layout/Sidebar.tsx` |
| 4 | `Logo` | `src/components/ui/Logo.tsx` |
| 5 | `LogoMark` | `src/components/ui/Logo.tsx` |

**Leitura arquitetural:** o shell compõe layout via componentes de UI puros; a marca é isolada em `Logo`/`LogoMark`, sem acoplamento ao estado financeiro.

### 5. `App → useFinance` (4 passos, cross-community)

| Passo | Símbolo | Arquivo |
| ---: | --- | --- |
| 1 | `App` | `src/App.tsx` |
| 2 | `AppShell` | `src/App.tsx` |
| 3 | `Sidebar` | `src/components/layout/Sidebar.tsx` |
| 4 | `useFinance` | `src/context/FinanceContext.tsx` |

**Leitura arquitetural:** este é o ponto de entrada do estado global. A Sidebar usa `useFinance` para exibir saldo/caixa, o que mantém a navegação sincronizada com os dados sem prop drilling.

### Ciclo de vida do estado

```text
localStorage (aurum.finance.v1)
        │
        ▼
loadInitialData() ── inválido/ausente ──▶ createSeedData()
        │
        ▼
financeReducer(state, action)  ◀── dispatch (páginas, modais, settings)
        │
        ├─▶ useEffect: grava estado em localStorage
        │
        └─▶ useMemo: deriva portfolio, availableCash, netWorth,
                     investmentMetrics, proventosByInvestment
                              │
                              ▼
                        consumidores via useFinance()
```

Ações do reducer: `ADD_TRANSACTIONS`, `UPDATE_TRANSACTION`, `DELETE_TRANSACTION`, `DUPLICATE_TRANSACTION`, `SET_BUDGETS`, `ADD_INVESTMENT`, `UPDATE_INVESTMENT`, `DELETE_INVESTMENT`, `ADD_MOVEMENT`, `UPDATE_SETTINGS`, `IMPORT_DATA`, `RESTORE_SAMPLE`, `CLEAR_DATA`.

## Modelo de dados

`FinanceData` é o agregado persistido:

| Campo | Conteúdo |
| --- | --- |
| `version` | Versão do schema (`DATA_VERSION = 1`). |
| `transactions` | Receitas/despesas, com parcelamento, recorrência, cartão, status e categoria. |
| `budgets` | Limite mensal por categoria (`Record<string, number>`). |
| `investments` | Ativos multi-classe: renda fixa, LCA, LCI, ações, FIIs e cripto. |
| `movements` | Aportes, resgates e proventos vinculados a um investimento. |
| `portfolioHistory` | Série mensal de valor investido vs. valor atual (mantida em até 36 pontos). |
| `settings` | Nome, caixa inicial e cotação USD editável. |

Tipos auxiliares relevantes: `Transaction`, `Investment`, `InvestmentMovement`, `HistoryPoint`, `WidgetSetting`, `WidgetDefinition`, `CategoryMeta`, `FinanceSettings`.

## Persistência

| Chave | Dono | Conteúdo |
| --- | --- | --- |
| `aurum.finance.v1` | `FinanceProvider` | Agregado `FinanceData` completo. |
| `aurum.theme.v1` | `AppShell` | Tema `dark` (Wealth Dark) ou `light` (Ledger Light). |
| `aurum.widgets.v1` | `WidgetProvider` | Configuração de cada widget: habilitado, tipo, período e empilhamento. |

Regras importantes:

- Leitura e escrita são defensivas (`try/catch`); falha de storage não quebra a UI.
- Dados inválidos no storage fazem fallback para o seed, não para erro.
- Importação JSON é validada e normalizada em `lib/backup.ts`.
- Exportação oferece backup JSON completo e CSV de transações/investimentos.

## Módulos-chave

| Módulo | Papel |
| --- | --- |
| `src/App.tsx` | Shell: tema, navegação, sidebar mobile, modais globais e drawer de personalização. |
| `src/context/FinanceContext.tsx` | Estado financeiro, reducer, seed/import/clear, histórico da carteira e valores derivados. |
| `src/context/WidgetContext.tsx` | Preferências de gráficos por página, com merge de defaults e reset por página. |
| `src/lib/finance.ts` | Núcleo de domínio: métricas de investimento, patrimônio, fluxo, orçamento, alocação, faturas e parcelas futuras. |
| `src/lib/dates.ts` | Períodos (`1m`…`all`), chaves de mês, bounds, vencimentos e aritmética de datas. |
| `src/lib/format.ts` | Moeda BRL/USD, números, percentuais, quantidade e parsing locale. |
| `src/lib/backup.ts` | Export/import JSON e CSV, download de arquivos e normalização. |
| `src/config.ts` | Catálogos de categorias, meios de pagamento, cartões, classes, indexadores e definições de widgets. |
| `src/data/seed.ts` | Geração de ~12 meses de dados coerentes com a data atual, 15 ativos e proventos. |

## Convenções e pontos de extensão

- **Nova página**: adicionar a `PageKey` em `types.ts`, criar o componente em `pages/`, registrar no `AppShell` e na `Sidebar`.
- **Novo gráfico**: declarar o widget em `WIDGET_DEFINITIONS` (`config.ts`) e renderizar via `ChartWidget`/`FinancialChart`. A preferência do usuário é resolvida automaticamente por `useWidgets`.
- **Nova regra financeira**: implementar como função pura em `lib/finance.ts`, recebendo dados e retornando valores derivados; nunca duplicar cálculo em componentes.
- **Nova ação de estado**: estender a união `FinanceAction` e o `financeReducer`; a persistência é automática pelo `useEffect`.
- **Novo formato de import/export**: concentrar em `lib/backup.ts`, com validação e normalização antes de entrar no estado.
- **Estilo**: CSS global por camada (`base`, `layout`, `components`, `pages`), com tema controlado por `data-theme` no elemento raiz.

## Observações sobre o índice

- O repositório foi indexado com `--skip-git --index-only`; não há histórico de commits nem atualização incremental.
- A extensão FTS do LadybugDB não pôde ser baixada no ambiente, então a busca BM25 está desabilitada; as consultas usadas aqui são estruturais (grafo, clusters e processos).
- A coesão e os nomes das áreas são heurísticos do GitNexus. `Cluster_17` e `Cluster_19` foram interpretados pelo conteúdo dos símbolos (backup/exportação e formatação de datas).
- O grafo reportou truncamento na extração de processos: 111 fluxos reportados a partir de 163 entry points candidatos, com 12 fluxos deduplicados descartados no limite de `maxProcesses`. Os fluxos listados são os mais bem ranqueados, não a totalidade do comportamento do sistema.
