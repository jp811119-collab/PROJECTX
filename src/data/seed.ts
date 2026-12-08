import type {
  FinanceData,
  Investment,
  InvestmentMovement,
  SavingsGoal,
  SavingsMovement,
  Transaction,
} from '../types'
import { DATA_VERSION } from '../config'
import { dateAtDay, getLastMonthKeys, toISODate, toDate } from '../lib/dates'
import { getPortfolioTotals, sum, uid } from '../lib/finance'

let transactionSequence = 0

function makeTransaction(input: Omit<Transaction, 'id' | 'createdAt'>): Transaction {
  transactionSequence += 1
  return {
    id: `seed-tx-${transactionSequence}`,
    createdAt: new Date().toISOString(),
    ...input,
  }
}

function statusForDate(date: string): Transaction['status'] {
  const now = new Date()
  const parsed = toDate(date)
  return parsed <= now ? 'pago' : 'pendente'
}

function cardFor(index: number): string {
  return index % 3 === 0 ? 'Mastercard Black' : 'Visa Infinite'
}

function buildTransactions(): Transaction[] {
  const transactions: Transaction[] = []
  const now = new Date()
  const currentDay = now.getDate()

  const add = (input: Omit<Transaction, 'id' | 'createdAt'>) => {
    transactions.push(makeTransaction(input))
  }

  for (let offset = 11; offset >= 0; offset -= 1) {
    const isCurrentMonth = offset === 0
    const dayAvailable = (day: number) => !isCurrentMonth || day <= currentDay
    const status = (day: number) => (dayAvailable(day) ? 'pago' : 'pendente')

    // Receitas
    const salary = 18500 + (offset % 4) * 450
    add({
      type: 'receita',
      description: 'Salário mensal',
      amount: salary,
      date: dateAtDay(offset, 1),
      category: 'Salário',
      subcategory: 'Salário CLT',
      paymentMethod: 'pix',
      status: status(1),
      recurrence: 'fixo',
      notes: 'Crédito em conta corrente',
    })

    if (offset % 2 === 0) {
      add({
        type: 'receita',
        description: 'Projeto de consultoria',
        amount: 2350 + ((offset * 270) % 1350),
        date: dateAtDay(offset, 2),
        category: 'Freelance',
        subcategory: 'Projetos',
        paymentMethod: 'pix',
        status: status(2),
        recurrence: 'unico',
        notes: 'NF emitida via plataforma',
      })
    }

    if (offset === 8) {
      add({
        type: 'receita',
        description: 'PLR anual',
        amount: 6800,
        date: dateAtDay(offset, 3),
        category: 'Bônus',
        subcategory: 'PLR',
        paymentMethod: 'pix',
        status: status(3),
        recurrence: 'unico',
        notes: 'Participação nos lucros e resultados',
      })
    }

    // Moradia
    add({
      type: 'despesa',
      description: 'Aluguel do apartamento',
      amount: 4800,
      date: dateAtDay(offset, 3),
      category: 'Moradia',
      subcategory: 'Aluguel',
      paymentMethod: 'boleto',
      status: status(3),
      recurrence: 'fixo',
      notes: 'Contrato reajustado anualmente',
    })
    add({
      type: 'despesa',
      description: 'Condomínio',
      amount: 920,
      date: dateAtDay(offset, 8),
      category: 'Moradia',
      subcategory: 'Condomínio',
      paymentMethod: 'boleto',
      status: status(8),
      recurrence: 'fixo',
    })
    add({
      type: 'despesa',
      description: 'Conta de energia',
      amount: 215 + ((offset * 37) % 95),
      date: dateAtDay(offset, 12),
      category: 'Moradia',
      subcategory: 'Energia',
      paymentMethod: 'pix',
      status: status(12),
      recurrence: 'fixo',
    })
    add({
      type: 'despesa',
      description: 'Conta de água',
      amount: 86 + ((offset * 7) % 22),
      date: dateAtDay(offset, 14),
      category: 'Moradia',
      subcategory: 'Água',
      paymentMethod: 'debito',
      status: status(14),
      recurrence: 'fixo',
    })
    add({
      type: 'despesa',
      description: 'Internet fibra 700MB',
      amount: 149.9,
      date: dateAtDay(offset, 15),
      category: 'Moradia',
      subcategory: 'Internet',
      paymentMethod: 'debito',
      status: status(15),
      recurrence: 'fixo',
    })

    // Alimentação
    add({
      type: 'despesa',
      description: 'Compra do mês — mercado',
      amount: 435 + ((offset * 23) % 125),
      date: dateAtDay(offset, 6),
      category: 'Alimentação',
      subcategory: 'Mercado',
      paymentMethod: 'pix',
      status: status(6),
      recurrence: 'unico',
    })
    add({
      type: 'despesa',
      description: 'Mercado — reposição',
      amount: 355 + ((offset * 17) % 95),
      date: dateAtDay(offset, 14),
      category: 'Alimentação',
      subcategory: 'Mercado',
      paymentMethod: 'credito',
      status: status(14),
      recurrence: 'unico',
      card: cardFor(offset),
    })
    add({
      type: 'despesa',
      description: 'Mercado — hortifruti',
      amount: 185 + ((offset * 11) % 70),
      date: dateAtDay(offset, 22),
      category: 'Alimentação',
      subcategory: 'Mercado',
      paymentMethod: 'debito',
      status: status(22),
      recurrence: 'unico',
    })
    add({
      type: 'despesa',
      description: 'Jantar em restaurante',
      amount: 165 + ((offset * 31) % 85),
      date: dateAtDay(offset, 9),
      category: 'Alimentação',
      subcategory: 'Restaurantes',
      paymentMethod: 'credito',
      status: status(9),
      recurrence: 'unico',
      card: 'Visa Infinite',
    })
    add({
      type: 'despesa',
      description: 'Almoço de domingo',
      amount: 205 + ((offset * 13) % 70),
      date: dateAtDay(offset, 23),
      category: 'Alimentação',
      subcategory: 'Restaurantes',
      paymentMethod: 'credito',
      status: status(23),
      recurrence: 'unico',
      card: 'Mastercard Black',
    })
    add({
      type: 'despesa',
      description: 'Delivery no fim de semana',
      amount: 78 + ((offset * 9) % 42),
      date: dateAtDay(offset, 12),
      category: 'Alimentação',
      subcategory: 'Delivery',
      paymentMethod: 'credito',
      status: status(12),
      recurrence: 'unico',
      card: 'Visa Infinite',
    })
    add({
      type: 'despesa',
      description: 'Cafeteria e padaria',
      amount: 46 + ((offset * 5) % 28),
      date: dateAtDay(offset, 27),
      category: 'Alimentação',
      subcategory: 'Café',
      paymentMethod: 'debito',
      status: status(27),
      recurrence: 'unico',
    })

    // Transporte
    add({
      type: 'despesa',
      description: 'Combustível',
      amount: 350 + ((offset * 29) % 110),
      date: dateAtDay(offset, 7),
      category: 'Transporte',
      subcategory: 'Combustível',
      paymentMethod: 'credito',
      status: status(7),
      recurrence: 'unico',
      card: 'Visa Infinite',
    })
    add({
      type: 'despesa',
      description: 'Aplicativos de mobilidade',
      amount: 115 + ((offset * 19) % 65),
      date: dateAtDay(offset, 19),
      category: 'Transporte',
      subcategory: 'Aplicativos',
      paymentMethod: 'pix',
      status: status(19),
      recurrence: 'unico',
    })
    add({
      type: 'despesa',
      description: 'Estacionamento mensal',
      amount: 180,
      date: dateAtDay(offset, 5),
      category: 'Transporte',
      subcategory: 'Estacionamento',
      paymentMethod: 'pix',
      status: status(5),
      recurrence: 'fixo',
    })

    // Saúde
    add({
      type: 'despesa',
      description: 'Plano de saúde',
      amount: 842.3,
      date: dateAtDay(offset, 10),
      category: 'Saúde',
      subcategory: 'Plano de saúde',
      paymentMethod: 'debito',
      status: status(10),
      recurrence: 'fixo',
    })
    add({
      type: 'despesa',
      description: 'Farmácia',
      amount: 112 + ((offset * 41) % 95),
      date: dateAtDay(offset, 17),
      category: 'Saúde',
      subcategory: 'Farmácia',
      paymentMethod: 'credito',
      status: status(17),
      recurrence: 'unico',
      card: 'Mastercard Black',
    })
    add({
      type: 'despesa',
      description: 'Academia',
      amount: 189.9,
      date: dateAtDay(offset, 6),
      category: 'Saúde',
      subcategory: 'Academia',
      paymentMethod: 'credito',
      status: status(6),
      recurrence: 'fixo',
      card: 'Visa Infinite',
    })

    // Lazer
    add({
      type: 'despesa',
      description: 'Cinema e lazer',
      amount: 92 + ((offset * 3) % 45),
      date: dateAtDay(offset, 21),
      category: 'Lazer',
      subcategory: 'Cinema',
      paymentMethod: 'pix',
      status: status(21),
      recurrence: 'unico',
    })
    add({
      type: 'despesa',
      description: 'Bar com amigos',
      amount: 178 + ((offset * 7) % 85),
      date: dateAtDay(offset, 28),
      category: 'Lazer',
      subcategory: 'Bares',
      paymentMethod: 'credito',
      status: status(28),
      recurrence: 'unico',
      card: 'Visa Infinite',
    })

    // Educação
    if (offset % 3 === 0) {
      add({
        type: 'despesa',
        description: 'Curso de inglês',
        amount: 349,
        date: dateAtDay(offset, 11),
        category: 'Educação',
        subcategory: 'Idiomas',
        paymentMethod: 'credito',
        status: status(11),
        recurrence: 'fixo',
        card: 'Mastercard Black',
      })
    }

    // Compras
    add({
      type: 'despesa',
      description: 'Vestuário e acessórios',
      amount: 289 + ((offset * 47) % 310),
      date: dateAtDay(offset, 20),
      category: 'Compras',
      subcategory: 'Vestuário',
      paymentMethod: 'credito',
      status: status(20),
      recurrence: 'unico',
      card: 'Visa Infinite',
    })

    // Assinaturas
    add({
      type: 'despesa',
      description: 'Streaming de vídeo',
      amount: 79.9,
      date: dateAtDay(offset, 5),
      category: 'Assinaturas',
      subcategory: 'Streaming',
      paymentMethod: 'credito',
      status: status(5),
      recurrence: 'fixo',
      card: 'Visa Infinite',
    })
    add({
      type: 'despesa',
      description: 'Streaming de música',
      amount: 21.9,
      date: dateAtDay(offset, 10),
      category: 'Assinaturas',
      subcategory: 'Música',
      paymentMethod: 'credito',
      status: status(10),
      recurrence: 'fixo',
      card: 'Visa Infinite',
    })

    // Outros
    if (offset % 2 === 0) {
      add({
        type: 'despesa',
        description: 'Presentes e pequenas despesas',
        amount: 155 + ((offset * 13) % 120),
        date: dateAtDay(offset, 26),
        category: 'Outros',
        subcategory: 'Presentes',
        paymentMethod: 'pix',
        status: status(26),
        recurrence: 'unico',
      })
    }
  }

  const addInstallmentPurchase = (options: {
    description: string
    installmentAmount: number
    installments: number
    startOffset: number
    day: number
    category: string
    subcategory: string
    card: string
    notes?: string
  }) => {
    const purchaseId = `purchase-${options.description.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    for (let index = 0; index < options.installments; index += 1) {
      const offset = options.startOffset - index
      const date = dateAtDay(offset, options.day)
      add({
        type: 'despesa',
        description: options.description,
        amount: options.installmentAmount,
        date,
        category: options.category,
        subcategory: options.subcategory,
        paymentMethod: 'credito',
        status: statusForDate(date),
        recurrence: 'parcelado',
        card: options.card,
        installmentNumber: index + 1,
        installmentTotal: options.installments,
        purchaseId,
        notes: options.notes,
      })
    }
  }

  addInstallmentPurchase({
    description: 'MacBook Pro M4',
    installmentAmount: 1299.9,
    installments: 12,
    startOffset: 7,
    day: 10,
    category: 'Compras',
    subcategory: 'Eletrônicos',
    card: 'Visa Infinite',
    notes: 'Compra parcelada em 12x sem juros',
  })

  addInstallmentPurchase({
    description: 'Viagem — Atacama',
    installmentAmount: 720,
    installments: 6,
    startOffset: 4,
    day: 18,
    category: 'Lazer',
    subcategory: 'Viagens',
    card: 'Mastercard Black',
    notes: 'Pacote de viagem em 6x',
  })

  return transactions
}

function buildInvestments(): Investment[] {
  return [
    {
      id: 'inv-tesouro-selic',
      class: 'renda-fixa',
      name: 'Tesouro Selic 2029',
      ticker: 'SELIC 2029',
      institution: 'Tesouro Nacional',
      indexer: 'selic',
      rate: 0.08,
      applicationDate: dateAtDay(18, 12),
      maturityDate: `${new Date().getFullYear() + 3}-03-01`,
      liquidity: 'D+1',
      investedAmount: 28000,
      currentValue: 31420,
      notes: 'Reserva de liquidez da carteira.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-cdb-prefixado',
      class: 'renda-fixa',
      name: 'CDB Prefixado 2027',
      ticker: 'CDB 13,2%',
      institution: 'Banco Inter',
      indexer: 'prefixado',
      rate: 13.2,
      applicationDate: dateAtDay(14, 9),
      maturityDate: `${new Date().getFullYear() + 1}-02-15`,
      liquidity: 'No vencimento',
      investedAmount: 15000,
      currentValue: 16910,
      notes: 'Proteção do CDI com taxa travada.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-tesouro-ipca',
      class: 'renda-fixa',
      name: 'Tesouro IPCA+ 2035',
      ticker: 'IPCA+ 2035',
      institution: 'Tesouro Nacional',
      indexer: 'ipca',
      rate: 6.2,
      applicationDate: dateAtDay(22, 21),
      maturityDate: `${new Date().getFullYear() + 9}-05-15`,
      liquidity: 'D+1',
      investedAmount: 22000,
      currentValue: 25300,
      notes: 'Proteção inflacionária de longo prazo.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-debentures',
      class: 'renda-fixa',
      name: 'Debênture ISA Energia',
      ticker: 'DEB ISA28',
      institution: 'ISA CTEEP',
      indexer: 'cdi',
      rate: 108,
      applicationDate: dateAtDay(11, 5),
      maturityDate: `${new Date().getFullYear() + 2}-04-15`,
      liquidity: 'D+30',
      investedAmount: 10000,
      currentValue: 11120,
      notes: 'Debênture incentivada de infraestrutura.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-lca-raizen',
      class: 'lca',
      name: 'LCA Raízen 2027',
      ticker: 'LCA RAÍZEN',
      institution: 'Banco Bradesco',
      indexer: 'cdi',
      rate: 95,
      applicationDate: dateAtDay(10, 16),
      maturityDate: `${new Date().getFullYear() + 1}-10-15`,
      liquidity: 'D+90',
      investedAmount: 18000,
      currentValue: 19450,
      notes: 'Título isento de IR para pessoa física.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-lci-habitacao',
      class: 'lci',
      name: 'LCI Habitação 2028',
      ticker: 'LCI HABITA',
      institution: 'Itaú Unibanco',
      indexer: 'ipca',
      rate: 5.8,
      applicationDate: dateAtDay(13, 20),
      maturityDate: `${new Date().getFullYear() + 2}-05-20`,
      liquidity: 'D+30',
      investedAmount: 20000,
      currentValue: 21300,
      notes: 'Crédito imobiliário com isenção de IR.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-petr4',
      class: 'acoes',
      name: 'Petrobras PN',
      ticker: 'PETR4',
      sector: 'Petróleo & Gás',
      quantity: 100,
      averagePrice: 32.4,
      currentPrice: 38.7,
      notes: 'Dividendos trimestrais.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-itub4',
      class: 'acoes',
      name: 'Itaú Unibanco PN',
      ticker: 'ITUB4',
      sector: 'Bancos',
      quantity: 200,
      averagePrice: 28.1,
      currentPrice: 33.25,
      notes: 'Posição core da carteira.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-wege3',
      class: 'acoes',
      name: 'WEG ON',
      ticker: 'WEGE3',
      sector: 'Bens Industriais',
      quantity: 80,
      averagePrice: 49.8,
      currentPrice: 54.1,
      notes: 'Exposição a exportação e eletrificação.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-hglg11',
      class: 'fiis',
      name: 'CSHG Logística',
      ticker: 'HGLG11',
      segment: 'Tijolo',
      quantity: 60,
      averagePrice: 158.2,
      currentPrice: 166.4,
      lastYield: 1.1,
      notes: 'Galpões logísticos de alto padrão.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-kncr11',
      class: 'fiis',
      name: 'Kinea Rendimentos',
      ticker: 'KNCR11',
      segment: 'Papel',
      quantity: 90,
      averagePrice: 102.4,
      currentPrice: 106.8,
      lastYield: 1.0,
      notes: 'Fundos de papel com CDI + prêmio.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-rzag11',
      class: 'fiis',
      name: 'Riza Agro',
      ticker: 'RZAG11',
      segment: 'Fiagro',
      quantity: 200,
      averagePrice: 9.8,
      currentPrice: 10.4,
      lastYield: 0.09,
      notes: 'Fiagro com exposição ao agronegócio.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-btc',
      class: 'cripto',
      name: 'Bitcoin',
      ticker: 'BTC',
      custody: 'wallet',
      quantity: 0.085,
      averagePriceUsd: 68500,
      currentPriceUsd: 98400,
      notes: 'Custódia em cold wallet.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-eth',
      class: 'cripto',
      name: 'Ethereum',
      ticker: 'ETH',
      custody: 'exchange',
      quantity: 0.9,
      averagePriceUsd: 2800,
      currentPriceUsd: 3420,
      notes: 'Staking desativado no momento.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inv-sol',
      class: 'cripto',
      name: 'Solana',
      ticker: 'SOL',
      custody: 'exchange',
      quantity: 8,
      averagePriceUsd: 140,
      currentPriceUsd: 190,
      notes: 'Posição tática em ativos alternativos.',
      createdAt: new Date().toISOString(),
    },
  ]
}

function buildMovements(): InvestmentMovement[] {
  const movements: InvestmentMovement[] = []
  const proventoSources = [
    { investmentId: 'inv-hglg11', ticker: 'HGLG11', base: 66, day: 15 },
    { investmentId: 'inv-kncr11', ticker: 'KNCR11', base: 90, day: 8 },
    { investmentId: 'inv-rzag11', ticker: 'RZAG11', base: 18, day: 25 },
    { investmentId: 'inv-petr4', ticker: 'PETR4', base: 72, day: 20 },
    { investmentId: 'inv-itub4', ticker: 'ITUB4', base: 84, day: 12 },
  ]

  for (let offset = 11; offset >= 0; offset -= 1) {
    proventoSources.forEach((source, index) => {
      const amount = source.base + ((offset * (index + 3) * 7) % 23) - 8
      movements.push({
        id: uid('seed-mov'),
        investmentId: source.investmentId,
        ticker: source.ticker,
        type: 'provento',
        date: dateAtDay(offset, source.day),
        amount: Math.max(amount, 0),
        notes: 'Provento creditado',
      })
    })
  }

  return movements
}

function buildSavingsGoals(): SavingsGoal[] {
  const targetIn = (months: number) => {
    const date = new Date()
    date.setMonth(date.getMonth() + months)
    return toISODate(date)
  }

  return [
    {
      id: 'goal-reserva',
      name: 'Reserva de emergência',
      targetAmount: 60000,
      initialAmount: 15000,
      targetDate: targetIn(12),
      color: '#10B981',
      icon: 'shield',
      notes: 'Seis meses de despesas para imprevistos.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'goal-europa',
      name: 'Viagem para a Europa',
      targetAmount: 24000,
      initialAmount: 4800,
      targetDate: targetIn(18),
      color: '#06B6D4',
      icon: 'plane',
      notes: 'Passagens, hospedagem e experiência de 21 dias.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'goal-apartamento',
      name: 'Entrada do apartamento',
      targetAmount: 120000,
      initialAmount: 32000,
      targetDate: targetIn(48),
      color: '#F59E0B',
      icon: 'home',
      notes: 'Sinal e custos de escritura do primeiro imóvel.',
      createdAt: new Date().toISOString(),
    },
  ]
}

function buildSavingsMovements(): SavingsMovement[] {
  const movements: SavingsMovement[] = []
  const plans = [
    { goalId: 'goal-reserva', base: 1800, day: 5, variation: 160 },
    { goalId: 'goal-europa', base: 900, day: 10, variation: 90 },
    { goalId: 'goal-apartamento', base: 2200, day: 15, variation: 220 },
  ]

  for (let offset = 5; offset >= 0; offset -= 1) {
    plans.forEach((plan, index) => {
      movements.push({
        id: uid('seed-sav'),
        goalId: plan.goalId,
        type: 'aporte',
        amount: plan.base + ((offset * (index + 2) * 13) % plan.variation),
        date: dateAtDay(offset, plan.day),
        notes: 'Aporte automático do mês',
      })
    })
  }

  movements.push({
    id: uid('seed-sav'),
    goalId: 'goal-europa',
    type: 'resgate',
    amount: 700,
    date: dateAtDay(3, 22),
    notes: 'Reserva usada em viagem curta',
  })

  return movements.sort((a, b) => b.date.localeCompare(a.date))
}

function buildPortfolioHistory(
  investments: Investment[],
  usdRate: number,
): FinanceData['portfolioHistory'] {
  const totals = getPortfolioTotals(investments, [], usdRate)
  const keys = getLastMonthKeys(12)
  const gainRatio = totals.invested > 0 ? totals.current / totals.invested : 1
  return keys.map((month, index) => {
    const progress = index / Math.max(keys.length - 1, 1)
    const invested =
      index === keys.length - 1
        ? totals.invested
        : Math.round((totals.invested * (0.8 + 0.2 * progress)) / 100) * 100
    const adjustedGain = 1 + (gainRatio - 1) * (0.3 + 0.7 * progress)
    const value =
      index === keys.length - 1
        ? totals.current
        : Math.round((invested * adjustedGain) / 100) * 100
    return {
      month,
      invested,
      value,
    }
  })
}

export function createSeedData(userName = 'Rafael Monteiro'): FinanceData {
  transactionSequence = 0
  const investments = buildInvestments()
  const movements = buildMovements()
  const settings = {
    userName: userName.trim() || 'Investidor',
    initialCash: 24500,
    usdRate: 5.42,
  }

  return {
    version: DATA_VERSION,
    transactions: buildTransactions(),
    budgets: {
      Moradia: 6200,
      Alimentação: 2800,
      Transporte: 1200,
      Saúde: 1100,
      Lazer: 1500,
      Educação: 600,
      Compras: 1000,
      Assinaturas: 250,
      Outros: 600,
    },
    investments,
    movements,
    savingsGoals: buildSavingsGoals(),
    savingsMovements: buildSavingsMovements(),
    portfolioHistory: buildPortfolioHistory(investments, settings.usdRate),
    settings,
  }
}

export function createEmptyData(settings: FinanceData['settings']): FinanceData {
  return {
    version: DATA_VERSION,
    transactions: [],
    budgets: {
      Moradia: 0,
      Alimentação: 0,
      Transporte: 0,
      Saúde: 0,
      Lazer: 0,
      Educação: 0,
      Compras: 0,
      Assinaturas: 0,
      Outros: 0,
    },
    investments: [],
    movements: [],
    savingsGoals: [],
    savingsMovements: [],
    portfolioHistory: [],
    settings: {
      ...settings,
      initialCash: 0,
    },
  }
}

export function seedTransactionsCount(): number {
  return sum(buildTransactions().map(() => 1))
}
