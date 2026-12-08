import type {
  CategoryMeta,
  ChartType,
  InvestmentClass,
  Indexer,
  PaymentMethod,
  PeriodKey,
  WidgetDefinition,
  WidgetSettings,
} from './types'

export const APP_NAME = 'Aurum'
export const STORAGE_KEY = 'aurum.finance.v1'
export const THEME_KEY = 'aurum.theme.v1'
export const WIDGET_STORAGE_KEY = 'aurum.widgets.v1'
export const AUTH_USERS_KEY = 'aurum.users.v1'
export const AUTH_SESSION_KEY = 'aurum.session.v1'
export const RATES_CACHE_KEY = 'aurum.rates.v1'
export const RATES_HISTORY_KEY = 'aurum.rates.history.v1'
export const DATA_VERSION = 1

export const SAVINGS_COLORS = [
  '#10B981',
  '#3B82F6',
  '#F59E0B',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
  '#F97316',
  '#2DD4BF',
]

export const getUserStorageKey = (userId: string): string => `${STORAGE_KEY}:${userId}`
export const getWidgetStorageKey = (userId: string): string => `${WIDGET_STORAGE_KEY}:${userId}`

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  {
    name: 'Moradia',
    color: '#3B82F6',
    subcategories: ['Aluguel', 'Condomínio', 'Energia', 'Internet', 'Água'],
  },
  {
    name: 'Alimentação',
    color: '#F59E0B',
    subcategories: ['Mercado', 'Restaurantes', 'Delivery', 'Café'],
  },
  {
    name: 'Transporte',
    color: '#06B6D4',
    subcategories: ['Combustível', 'Aplicativos', 'Manutenção', 'Estacionamento'],
  },
  {
    name: 'Saúde',
    color: '#10B981',
    subcategories: ['Plano de saúde', 'Farmácia', 'Academia', 'Consultas'],
  },
  {
    name: 'Lazer',
    color: '#8B5CF6',
    subcategories: ['Viagens', 'Cinema', 'Bares', 'Hobbies'],
  },
  {
    name: 'Educação',
    color: '#EC4899',
    subcategories: ['Cursos', 'Livros', 'Idiomas'],
  },
  {
    name: 'Compras',
    color: '#F97316',
    subcategories: ['Vestuário', 'Eletrônicos', 'Casa', 'Presentes'],
  },
  {
    name: 'Assinaturas',
    color: '#A78BFA',
    subcategories: ['Streaming', 'Software', 'Música'],
  },
  {
    name: 'Outros',
    color: '#64748B',
    subcategories: ['Tarifas', 'Doações', 'Impostos', 'Outros'],
  },
]

export const INCOME_CATEGORIES: CategoryMeta[] = [
  {
    name: 'Salário',
    color: '#10B981',
    subcategories: ['Salário CLT', '13º salário', 'Férias'],
  },
  {
    name: 'Freelance',
    color: '#06B6D4',
    subcategories: ['Projetos', 'Consultoria', 'Palestras'],
  },
  {
    name: 'Bônus',
    color: '#F59E0B',
    subcategories: ['PLR', 'Bônus por meta', 'Outros'],
  },
  {
    name: 'Outros',
    color: '#64748B',
    subcategories: ['Reembolso', 'Venda', 'Presente'],
  },
]

export const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string; short: string; color: string }> = [
  { value: 'pix', label: 'Pix', short: 'Pix', color: '#10B981' },
  { value: 'credito', label: 'Cartão de crédito', short: 'Crédito', color: '#8B5CF6' },
  { value: 'debito', label: 'Cartão de débito', short: 'Débito', color: '#06B6D4' },
  { value: 'boleto', label: 'Boleto', short: 'Boleto', color: '#F59E0B' },
  { value: 'dinheiro', label: 'Dinheiro', short: 'Dinheiro', color: '#94A3B8' },
]

export const CARDS = [
  { id: 'visa', name: 'Visa Infinite', last4: '4821', dueDay: 10, limit: 18000, color: '#3B82F6' },
  { id: 'master', name: 'Mastercard Black', last4: '7710', dueDay: 17, limit: 12000, color: '#8B5CF6' },
]

export const INVESTMENT_CLASSES: Array<{
  key: InvestmentClass
  label: string
  shortLabel: string
  color: string
  description: string
}> = [
  {
    key: 'renda-fixa',
    label: 'Renda Fixa',
    shortLabel: 'Renda fixa',
    color: '#3B82F6',
    description: 'Tesouro, CDB e debêntures',
  },
  { key: 'lca', label: 'LCA', shortLabel: 'LCA', color: '#10B981', description: 'Agronegócio · isenta de IR' },
  { key: 'lci', label: 'LCI', shortLabel: 'LCI', color: '#2DD4BF', description: 'Imobiliário · isenta de IR' },
  { key: 'acoes', label: 'Ações', shortLabel: 'Ações', color: '#F59E0B', description: 'Renda variável Brasil' },
  { key: 'fiis', label: 'FIIs', shortLabel: 'FIIs', color: '#F97316', description: 'Fundos imobiliários' },
  { key: 'cripto', label: 'Criptomoedas', shortLabel: 'Cripto', color: '#8B5CF6', description: 'Ativos digitais' },
]

export const CLASS_FILTERS: Array<{ key: 'all' | InvestmentClass; label: string }> = [
  { key: 'all', label: 'Todas' },
  { key: 'renda-fixa', label: 'Renda Fixa' },
  { key: 'lca', label: 'LCA' },
  { key: 'lci', label: 'LCI' },
  { key: 'acoes', label: 'Ações' },
  { key: 'fiis', label: 'FIIs' },
  { key: 'cripto', label: 'Criptomoedas' },
]

export const INDEXERS: Array<{ value: Indexer; label: string; suffix: string }> = [
  { value: 'selic', label: 'Selic +', suffix: '% a.a.' },
  { value: 'cdi', label: '% do CDI', suffix: '% do CDI' },
  { value: 'ipca', label: 'IPCA +', suffix: '% a.a.' },
  { value: 'prefixado', label: 'Prefixado', suffix: '% a.a.' },
]

export const PERIODS: Array<{ value: PeriodKey; label: string; short: string }> = [
  { value: '1m', label: 'Mensal', short: 'Mês atual' },
  { value: '3m', label: 'Trimestral', short: '3 meses' },
  { value: '6m', label: 'Semestral', short: '6 meses' },
  { value: '12m', label: 'Anual', short: '12 meses' },
  { value: 'all', label: 'Tudo', short: 'Todo o período' },
]

export const CHART_TYPE_LABELS: Record<ChartType, string> = {
  bar: 'Barra',
  line: 'Linha',
  area: 'Área',
  donut: 'Rosca',
  table: 'Tabela',
}

export const CHART_TYPE_ICONS: Record<ChartType, string> = {
  bar: 'bar',
  line: 'line',
  area: 'area',
  donut: 'donut',
  table: 'table',
}

export const WIDGET_DEFINITIONS: WidgetDefinition[] = [
  {
    id: 'overview-flow',
    page: 'overview',
    title: 'Fluxo de caixa',
    description: 'Entradas, saídas e o saldo líquido de cada mês',
    types: ['bar', 'line', 'area', 'table'],
    defaultType: 'bar',
    defaultPeriod: '6m',
    supportsPeriod: true,
    supportsStacked: true,
    group: 'Análise de fluxo',
  },
  {
    id: 'overview-wealth',
    page: 'overview',
    title: 'Evolução do patrimônio',
    description: 'Patrimônio total e capital investido ao longo do tempo',
    types: ['area', 'line', 'bar', 'table'],
    defaultType: 'area',
    defaultPeriod: '12m',
    supportsPeriod: true,
    group: 'Patrimônio',
  },
  {
    id: 'overview-allocation',
    page: 'overview',
    title: 'Alocação da carteira',
    description: 'Distribuição do patrimônio investido por classe',
    types: ['donut', 'bar', 'table'],
    defaultType: 'donut',
    defaultPeriod: 'all',
    supportsPeriod: false,
    group: 'Patrimônio',
  },
  {
    id: 'overview-categories',
    page: 'overview',
    title: 'Onde o dinheiro vai',
    description: 'Despesas agrupadas por categoria',
    types: ['donut', 'bar', 'table'],
    defaultType: 'donut',
    defaultPeriod: '1m',
    supportsPeriod: true,
    group: 'Gastos',
  },
  {
    id: 'expenses-flow',
    page: 'expenses',
    title: 'Receitas vs. despesas',
    description: 'Colunas agrupadas e linha de saldo líquido',
    types: ['bar', 'line', 'area', 'table'],
    defaultType: 'bar',
    defaultPeriod: '6m',
    supportsPeriod: true,
    supportsStacked: true,
    group: 'Visão geral',
  },
  {
    id: 'expenses-categories',
    page: 'expenses',
    title: 'Gastos por categoria',
    description: 'Participação de cada categoria nas despesas',
    types: ['donut', 'bar', 'table'],
    defaultType: 'donut',
    defaultPeriod: '6m',
    supportsPeriod: true,
    group: 'Visão geral',
  },
  {
    id: 'expenses-payments',
    page: 'expenses',
    title: 'Formas de pagamento',
    description: 'Como você tem realizado seus gastos',
    types: ['donut', 'bar', 'table'],
    defaultType: 'donut',
    defaultPeriod: '6m',
    supportsPeriod: true,
    group: 'Visão geral',
  },
  {
    id: 'expenses-cumulative',
    page: 'expenses',
    title: 'Saldo acumulado',
    description: 'Evolução do caixa acumulado no período',
    types: ['area', 'line', 'bar', 'table'],
    defaultType: 'area',
    defaultPeriod: '6m',
    supportsPeriod: true,
    group: 'Visão geral',
  },
  {
    id: 'expenses-budget',
    page: 'expenses',
    title: 'Orçado vs. realizado',
    description: 'Aderência do orçamento por categoria',
    types: ['bar', 'line', 'table'],
    defaultType: 'bar',
    defaultPeriod: '1m',
    supportsPeriod: true,
    supportsStacked: false,
    group: 'Orçamento',
  },
  {
    id: 'invest-allocation',
    page: 'investments',
    title: 'Alocação da carteira',
    description: 'Distribuição atual por classe de ativo',
    types: ['donut', 'bar', 'table'],
    defaultType: 'donut',
    defaultPeriod: 'all',
    supportsPeriod: false,
    group: 'Carteira',
  },
  {
    id: 'invest-evolution',
    page: 'investments',
    title: 'Evolução patrimonial',
    description: 'Valor da carteira comparado ao total aportado',
    types: ['area', 'line', 'bar', 'table'],
    defaultType: 'area',
    defaultPeriod: '12m',
    supportsPeriod: true,
    group: 'Carteira',
  },
  {
    id: 'invest-provents',
    page: 'investments',
    title: 'Proventos & rendimentos',
    description: 'Histórico mensal e projeção dos próximos meses',
    types: ['bar', 'line', 'table'],
    defaultType: 'bar',
    defaultPeriod: '12m',
    supportsPeriod: true,
    group: 'Renda',
  },
  {
    id: 'invest-performance',
    page: 'investments',
    title: 'Rentabilidade por classe',
    description: 'Resultado acumulado e retorno percentual',
    types: ['bar', 'table'],
    defaultType: 'bar',
    defaultPeriod: 'all',
    supportsPeriod: false,
    group: 'Performance',
  },
]

export const getDefaultWidgetSettings = (): WidgetSettings =>
  Object.fromEntries(
    WIDGET_DEFINITIONS.map((widget) => [
      widget.id,
      {
        enabled: true,
        type: widget.defaultType,
        period: widget.defaultPeriod,
        stacked: false,
      },
    ]),
  )

export const getCategoryMeta = (name: string, type: 'receita' | 'despesa' = 'despesa') => {
  const list = type === 'receita' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  return (
    list.find((category) => category.name === name) ?? {
      name,
      color: '#64748B',
      subcategories: [],
    }
  )
}

export const getInvestmentClass = (key: InvestmentClass) =>
  INVESTMENT_CLASSES.find((item) => item.key === key) ?? INVESTMENT_CLASSES[0]

export const getPaymentMethod = (key: PaymentMethod) =>
  PAYMENT_METHODS.find((method) => method.value === key) ?? PAYMENT_METHODS[0]
