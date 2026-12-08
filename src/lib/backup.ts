import { CARDS, DATA_VERSION, EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../config'
import type { FinanceData, Investment, PaymentMethod, Recurrence, Transaction } from '../types'
import { formatDate, monthKey, toISODate } from './dates'
import {
  getInvestmentMetrics,
  getPortfolioTotals,
  getProventosForInvestment,
  uid,
} from './finance'
import { formatCurrency, formatNumber, parseLocaleNumber } from './format'
import { getSavingsGoalMetrics } from './savings'

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportBackupJson(data: FinanceData): void {
  downloadTextFile(
    JSON.stringify(data, null, 2),
    `aurum-backup-${toISODate(new Date())}.json`,
    'application/json;charset=utf-8',
  )
}

export function parseImportedJson(text: string): FinanceData {
  const parsed = JSON.parse(text) as Partial<FinanceData>
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo JSON inválido.')
  }
  if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.investments)) {
    throw new Error('O backup não contém lançamentos ou investimentos válidos.')
  }
  if (!parsed.settings || typeof parsed.settings.usdRate !== 'number') {
    throw new Error('O backup não contém as configurações esperadas.')
  }
  return {
    version: parsed.version ?? DATA_VERSION,
    transactions: parsed.transactions.map(normalizeTransaction),
    budgets: parsed.budgets ?? {},
    investments: parsed.investments,
    movements: Array.isArray(parsed.movements) ? parsed.movements : [],
    savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
    savingsMovements: Array.isArray(parsed.savingsMovements) ? parsed.savingsMovements : [],
    portfolioHistory: Array.isArray(parsed.portfolioHistory) ? parsed.portfolioHistory : [],
    settings: {
      userName: parsed.settings.userName ?? 'Investidor',
      initialCash: Number(parsed.settings.initialCash) || 0,
      usdRate: Number(parsed.settings.usdRate) || 5.4,
    },
  }
}

function normalizeTransaction(transaction: Transaction): Transaction {
  return {
    ...transaction,
    id: transaction.id || uid('tx'),
    amount: Number(transaction.amount) || 0,
    status: transaction.status === 'pendente' ? 'pendente' : 'pago',
  }
}

const csvEscape = (value: unknown): string => {
  const text = String(value ?? '')
  if (/[";\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function exportTransactionsCsv(data: FinanceData): void {
  const headers = [
    'Data',
    'Tipo',
    'Descrição',
    'Categoria',
    'Subcategoria',
    'Forma de pagamento',
    'Status',
    'Recorrência',
    'Cartão',
    'Parcela',
    'Valor',
    'Observações',
  ]
  const rows = [...data.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((transaction) => [
      formatDate(transaction.date, 'dd/MM/yyyy'),
      transaction.type === 'receita' ? 'Receita' : 'Despesa',
      transaction.description,
      transaction.category,
      transaction.subcategory,
      PAYMENT_METHODS.find((method) => method.value === transaction.paymentMethod)?.label ??
        transaction.paymentMethod,
      transaction.status === 'pago' ? 'Pago/Recebido' : 'Pendente/Agendado',
      transaction.recurrence === 'fixo'
        ? 'Fixo'
        : transaction.recurrence === 'parcelado'
          ? 'Parcelado'
          : 'Único',
      transaction.card ?? '',
      transaction.installmentNumber
        ? `${transaction.installmentNumber}/${transaction.installmentTotal}`
        : '',
      formatNumber(transaction.amount),
      transaction.notes ?? '',
    ])
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(';')).join('\r\n')
  downloadTextFile(`\uFEFF${csv}`, `aurum-lancamentos-${toISODate(new Date())}.csv`, 'text/csv;charset=utf-8')
}

export function exportInvestmentsCsv(data: FinanceData): void {
  const headers = [
    'Classe',
    'Ativo',
    'Ticker',
    'Instituição',
    'Indexador',
    'Taxa',
    'Aplicação',
    'Vencimento',
    'Liquidez',
    'Quantidade',
    'Preço médio',
    'Preço atual',
    'Aporte',
    'Valor atual',
    'Proventos',
    'Rentabilidade',
  ]
  const rows = data.investments.map((investment) => {
    const metrics = getInvestmentMetrics(investment, data.settings.usdRate)
    return [
      investment.class,
      investment.name,
      investment.ticker,
      investment.institution ?? '',
      investment.indexer ?? '',
      investment.rate ?? '',
      investment.applicationDate ? formatDate(investment.applicationDate, 'dd/MM/yyyy') : '',
      investment.maturityDate ? formatDate(investment.maturityDate, 'dd/MM/yyyy') : '',
      investment.liquidity ?? '',
      investment.quantity ?? '',
      investment.class === 'cripto'
        ? formatNumber(investment.averagePriceUsd ?? 0)
        : formatNumber(investment.averagePrice ?? 0),
      investment.class === 'cripto'
        ? formatNumber(investment.currentPriceUsd ?? 0)
        : formatNumber(investment.currentPrice ?? 0),
      formatNumber(metrics.invested),
      formatNumber(metrics.current),
      formatNumber(getProventosForInvestment(investment.id, data.movements)),
      formatNumber(metrics.profitPct),
    ]
  })
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(';')).join('\r\n')
  downloadTextFile(`\uFEFF${csv}`, `aurum-carteira-${toISODate(new Date())}.csv`, 'text/csv;charset=utf-8')
}

export function exportSavingsCsv(data: FinanceData): void {
  const headers = [
    'Meta',
    'Valor alvo',
    'Valor guardado',
    'Progresso',
    'Data alvo',
    'Aportes',
    'Resgates',
    'Observações',
  ]
  const rows = data.savingsGoals.map((goal) => {
    const metrics = getSavingsGoalMetrics(goal, data.savingsMovements)
    return [
      goal.name,
      formatNumber(goal.targetAmount),
      formatNumber(metrics.saved),
      formatNumber(metrics.progress),
      goal.targetDate ? formatDate(goal.targetDate, 'dd/MM/yyyy') : '',
      formatNumber(metrics.contributed),
      formatNumber(metrics.withdrawn),
      goal.notes ?? '',
    ]
  })
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(';')).join('\r\n')
  downloadTextFile(
    `\uFEFF${csv}`,
    `aurum-poupanca-${toISODate(new Date())}.csv`,
    'text/csv;charset=utf-8',
  )
}

function parseCsvRows(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '')
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? ''
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let index = 0; index < clean.length; index += 1) {
    const char = clean[index]
    const next = clean[index + 1]
    if (char === '"') {
      if (inQuotes && next === '"') {
        field += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === delimiter && !inQuotes) {
      row.push(field)
      field = ''
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') index += 1
      row.push(field)
      if (row.some((value) => value.trim() !== '')) rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  row.push(field)
  if (row.some((value) => value.trim() !== '')) rows.push(row)
  return rows
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function parseDateValue(value: string): string {
  const trimmed = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (match) return `${match[3]}-${match[2]}-${match[1]}`
  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? toISODate(new Date()) : toISODate(parsed)
}

function paymentFromLabel(value: string): PaymentMethod {
  const normalized = normalizeHeader(value)
  if (normalized.includes('pix')) return 'pix'
  if (normalized.includes('credito')) return 'credito'
  if (normalized.includes('debito')) return 'debito'
  if (normalized.includes('boleto')) return 'boleto'
  if (normalized.includes('dinheiro')) return 'dinheiro'
  return 'pix'
}

function recurrenceFromLabel(value: string): Recurrence {
  const normalized = normalizeHeader(value)
  if (normalized.includes('fix')) return 'fixo'
  if (normalized.includes('parcel')) return 'parcelado'
  return 'unico'
}

export function importTransactionsCsv(text: string): Transaction[] {
  const rows = parseCsvRows(text)
  if (rows.length < 2) throw new Error('A planilha não contém lançamentos.')
  const headers = rows[0].map(normalizeHeader)
  const find = (...candidates: string[]) => {
    for (const candidate of candidates) {
      const index = headers.indexOf(normalizeHeader(candidate))
      if (index >= 0) return index
    }
    return -1
  }
  const indexes = {
    date: find('Data', 'date'),
    type: find('Tipo', 'type'),
    description: find('Descrição', 'Descricao', 'description'),
    category: find('Categoria', 'category'),
    subcategory: find('Subcategoria', 'subcategory'),
    method: find('Forma de pagamento', 'Forma', 'payment'),
    status: find('Status', 'status'),
    recurrence: find('Recorrência', 'Recorrencia', 'recurrence'),
    card: find('Cartão', 'Cartao', 'card'),
    installment: find('Parcela', 'installment'),
    amount: find('Valor', 'amount'),
    notes: find('Observações', 'Observacoes', 'notes'),
  }
  if (indexes.date < 0 || indexes.description < 0 || indexes.amount < 0) {
    throw new Error('Cabeçalhos obrigatórios ausentes: Data, Descrição e Valor.')
  }
  return rows.slice(1).map((row, index) => {
    const type = normalizeHeader(row[indexes.type] ?? '').includes('receita') ? 'receita' : 'despesa'
    const rawAmount = row[indexes.amount] ?? '0'
    const amount = Math.abs(parseLocaleNumber(rawAmount))
    const installmentText = indexes.installment >= 0 ? row[indexes.installment] ?? '' : ''
    const installmentMatch = installmentText.match(/(\d+)\s*\/\s*(\d+)/)
    const category =
      row[indexes.category] ||
      EXPENSE_CATEGORIES[index % EXPENSE_CATEGORIES.length]?.name ||
      'Outros'
    const statusLabel = normalizeHeader(indexes.status >= 0 ? row[indexes.status] : '')
    return {
      id: uid('imported'),
      type,
      description: row[indexes.description] || 'Lançamento importado',
      amount,
      date: parseDateValue(row[indexes.date] ?? ''),
      category,
      subcategory: row[indexes.subcategory] ?? '',
      paymentMethod: paymentFromLabel(indexes.method >= 0 ? row[indexes.method] : ''),
      status: statusLabel.includes('pendente') || statusLabel.includes('agendado') ? 'pendente' : 'pago',
      recurrence: recurrenceFromLabel(indexes.recurrence >= 0 ? row[indexes.recurrence] : ''),
      card: indexes.card >= 0 ? row[indexes.card] || undefined : undefined,
      installmentNumber: installmentMatch ? Number(installmentMatch[1]) : undefined,
      installmentTotal: installmentMatch ? Number(installmentMatch[2]) : undefined,
      notes: indexes.notes >= 0 ? row[indexes.notes] || undefined : undefined,
      createdAt: new Date().toISOString(),
    } satisfies Transaction
  })
}

export function getPortfolioCsvPreview(data: FinanceData): string {
  const totals = getPortfolioTotals(data.investments, data.movements, data.settings.usdRate)
  return `Carteira com ${data.investments.length} ativos · ${formatCurrency(totals.current)} em valor atual`
}

export function suggestCardName(investment: Investment): string {
  return investment.institution ?? CARDS[0].name
}

export function currentMonthStamp(): string {
  return monthKey(new Date())
}
