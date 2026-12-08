import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  CircleAlert,
  Globe2,
  LineChart,
  RefreshCw,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { FinancialChart } from '../components/charts/FinancialChart'
import { Badge } from '../components/ui/Badges'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { NumberInput, Select } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { useCurrencies } from '../context/CurrencyContext'
import {
  ALL_CURRENCIES,
  BRL_META,
  CURRENCIES,
  CURRENCY_MAP,
  convertCurrency,
  fetchCurrencyHistory,
  formatCurrencyCode,
  formatRate,
  type CurrencyHistoryPoint,
  type RatesSource,
} from '../lib/currencies'
import { formatPercent } from '../lib/format'

const EMERALD = '#10B981'
const GOLD = '#F59E0B'
const RED = '#EF4444'
const CYAN = '#06B6D4'

const FEATURED = ['USD', 'EUR', 'GBP'] as const

const SOURCE_LABELS: Record<RatesSource, string> = {
  awesomeapi: 'AwesomeAPI · tempo real',
  'er-api': 'ExchangeRate-API',
  cache: 'Cache local',
  offline: 'Referência offline',
}

type RangeKey = '7' | '30' | '90'

const RANGES: Array<{ value: RangeKey; label: string }> = [
  { value: '7', label: '7 dias' },
  { value: '30', label: '30 dias' },
  { value: '90', label: '90 dias' },
]

function timeLabel(date: Date | null): string {
  if (!date) return 'aguardando conexão'
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function changeTone(value?: number): string {
  if (typeof value !== 'number' || value === 0) return 'neutral'
  return value > 0 ? 'positive' : 'negative'
}

export function CurrenciesPage() {
  const {
    quotes,
    loading,
    refreshing,
    error,
    source,
    lastUpdated,
    isStale,
    refresh,
  } = useCurrencies()

  const [selected, setSelected] = useState('USD')
  const [range, setRange] = useState<RangeKey>('30')
  const [history, setHistory] = useState<CurrencyHistoryPoint[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const [amount, setAmount] = useState(1000)
  const [from, setFrom] = useState('BRL')
  const [to, setTo] = useState('USD')

  const requestId = useRef(0)

  useEffect(() => {
    if (selected === 'BRL') {
      setHistory([])
      setHistoryError(null)
      setHistoryLoading(false)
      return
    }
    let cancelled = false
    const id = ++requestId.current
    setHistoryLoading(true)
    setHistoryError(null)
    fetchCurrencyHistory(selected, Number(range))
      .then((points) => {
        if (cancelled || id !== requestId.current) return
        setHistory(points)
      })
      .catch(() => {
        if (cancelled || id !== requestId.current) return
        setHistory([])
        setHistoryError('Não foi possível carregar o histórico desta moeda agora.')
      })
      .finally(() => {
        if (cancelled || id !== requestId.current) return
        setHistoryLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selected, range])

  const selectedMeta = CURRENCY_MAP[selected] ?? BRL_META
  const selectedQuote = quotes[selected]

  const watchlist = useMemo(() => {
    const term = search.trim().toLowerCase()
    return CURRENCIES.filter((currency) => {
      if (!term) return true
      return (
        currency.code.toLowerCase().includes(term) ||
        currency.name.toLowerCase().includes(term)
      )
    })
  }, [search])

  const converted = convertCurrency(amount, from, to, quotes)
  const unitRate = convertCurrency(1, from, to, quotes)

  const historyStats = useMemo(() => {
    if (history.length < 2) return null
    const values = history.map((point) => point.value)
    const first = values[0]
    const last = values[values.length - 1]
    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((total, value) => total + value, 0) / values.length,
      change: first > 0 ? ((last - first) / first) * 100 : 0,
    }
  }, [history])

  const swap = () => {
    setFrom(to)
    setTo(from)
  }

  const chooseCurrency = (code: string) => {
    setSelected(code)
    if (code !== 'BRL') setTo(code)
  }

  return (
    <div className="page currencies-page">
      <PageHeader
        kicker="Mercado global"
        title="Câmbio em tempo real"
        subtitle="Acompanhe o dólar, o euro e as principais moedas do mundo, converta valores e leia o histórico de cada par."
        meta={
          <div className="page-meta-group">
            <span className="page-meta-chip">
              <span className={`live-dot ${source === 'offline' ? 'live-dot-warning' : ''}`} />
              {source ? SOURCE_LABELS[source] : 'Conectando…'}
            </span>
            <span className="page-meta-chip">
              <CalendarDays size={13} /> Atualizado às {timeLabel(lastUpdated)}
            </span>
            {isStale ? (
              <span className="page-meta-chip page-meta-warning">
                <CircleAlert size={13} /> valores em cache
              </span>
            ) : null}
          </div>
        }
        actions={
          <Button
            variant="secondary"
            icon={<RefreshCw size={16} className={refreshing ? 'spin-icon' : ''} />}
            onClick={() => void refresh()}
            disabled={refreshing}
          >
            {refreshing ? 'Atualizando…' : 'Atualizar cotações'}
          </Button>
        }
      />

      {error ? (
        <div className="currency-error-banner" role="status">
          <span className="currency-error-icon">
            <CircleAlert size={17} />
          </span>
          <div>
            <strong>Cotações podem estar desatualizadas</strong>
            <span>{error}</span>
          </div>
          <Button variant="ghost" size="sm" icon={<RefreshCw size={13} />} onClick={() => void refresh()}>
            Tentar novamente
          </Button>
        </div>
      ) : null}

      <section className="currency-featured-grid" aria-label="Principais moedas">
        {FEATURED.map((code) => {
          const meta = CURRENCY_MAP[code]
          const quote = quotes[code]
          const tone = changeTone(quote?.pctChange)
          return (
            <article
              className={`currency-featured currency-featured-${code.toLowerCase()} ${
                selected === code ? 'currency-featured-active' : ''
              }`.trim()}
              key={code}
              onClick={() => chooseCurrency(code)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  chooseCurrency(code)
                }
              }}
              role="button"
              tabIndex={0}
              aria-pressed={selected === code}
            >
              <div className="currency-featured-top">
                <span className="currency-flag">{meta?.flag ?? '🏳️'}</span>
                <div className="currency-featured-title">
                  <strong>{code}</strong>
                  <span>{meta?.name}</span>
                </div>
                <span className={`currency-change currency-change-${tone}`}>
                  {typeof quote?.pctChange === 'number' ? (
                    quote.pctChange >= 0 ? (
                      <ArrowUpRight size={13} />
                    ) : (
                      <ArrowDownRight size={13} />
                    )
                  ) : (
                    <Sparkles size={13} />
                  )}
                  {typeof quote?.pctChange === 'number'
                    ? formatPercent(quote.pctChange, 2, true)
                    : '—'}
                </span>
              </div>
              <div className="currency-featured-value">
                {quote ? formatRate(quote.bid) : loading ? 'Carregando…' : '—'}
                <span>por 1 {code}</span>
              </div>
              <div className="currency-featured-foot">
                <span>
                  Máx. <strong>{quote?.high ? formatRate(quote.high) : '—'}</strong>
                </span>
                <span>
                  Mín. <strong>{quote?.low ? formatRate(quote.low) : '—'}</strong>
                </span>
                <span className="currency-featured-cta">
                  Analisar <ArrowRight size={12} />
                </span>
              </div>
            </article>
          )
        })}
      </section>

      <section className="panel currency-converter" aria-label="Conversor de moedas">
        <div className="currency-converter-head">
          <span className="currency-converter-icon">
            <ArrowLeftRight size={17} />
          </span>
          <div>
            <span className="eyebrow">Conversor</span>
            <h2>Converta na cotação de agora</h2>
          </div>
          <span className="currency-converter-live">
            <span className={`live-dot ${source === 'offline' ? 'live-dot-warning' : ''}`} />
            {source === 'offline' ? 'referência offline' : 'taxa ao vivo'}
          </span>
        </div>

        <div className="currency-converter-grid">
          <div className="currency-converter-side">
            <span className="currency-converter-label">Você envia</span>
            <NumberInput
              value={amount}
              onChange={setAmount}
              suffix={CURRENCY_MAP[from]?.symbol ?? from}
              decimals={2}
              aria-label="Valor a converter"
            />
            <Select
              aria-label="Moeda de origem"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            >
              {ALL_CURRENCIES.map((currency) => (
                <option value={currency.code} key={currency.code}>
                  {currency.flag} {currency.code} · {currency.name}
                </option>
              ))}
            </Select>
          </div>

          <button
            type="button"
            className="currency-swap"
            onClick={swap}
            aria-label="Inverter moedas"
            title="Inverter moedas"
          >
            <ArrowLeftRight size={17} />
          </button>

          <div className="currency-converter-side currency-converter-result">
            <span className="currency-converter-label">Você recebe</span>
            <strong>{formatCurrencyCode(converted, to)}</strong>
            <span className="currency-converter-rate">
              1 {from} = {unitRate ? formatCurrencyCode(unitRate, to) : '—'} · 1 {to} ={' '}
              {unitRate ? formatCurrencyCode(1 / unitRate, from) : '—'}
            </span>
            <Select
              aria-label="Moeda de destino"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            >
              {ALL_CURRENCIES.map((currency) => (
                <option value={currency.code} key={currency.code}>
                  {currency.flag} {currency.code} · {currency.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </section>

      <section className="dashboard-grid">
        <article className="panel span-5 currency-watchlist">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Radar</span>
              <h2>Moedas monitoradas</h2>
              <p>Selecione uma moeda para ver o histórico detalhado.</p>
            </div>
            <Badge tone="info">{CURRENCIES.length}</Badge>
          </header>
          <div className="currency-watchlist-search">
            <Search size={14} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar moeda..."
              aria-label="Buscar moeda"
            />
          </div>
          <div className="currency-watchlist-rows">
            {watchlist.map((currency) => {
              const quote = quotes[currency.code]
              const tone = changeTone(quote?.pctChange)
              const active = selected === currency.code
              return (
                <button
                  type="button"
                  key={currency.code}
                  className={`currency-watch-row ${active ? 'currency-watch-row-active' : ''}`.trim()}
                  onClick={() => chooseCurrency(currency.code)}
                >
                  <span className="currency-flag currency-flag-sm">{currency.flag}</span>
                  <span className="currency-watch-copy">
                    <strong>{currency.code}</strong>
                    <span>{currency.name}</span>
                  </span>
                  <span className="currency-watch-value">
                    <strong>{quote ? formatRate(quote.bid) : '—'}</strong>
                    <span className={`currency-change currency-change-${tone}`}>
                      {typeof quote?.pctChange === 'number'
                        ? formatPercent(quote.pctChange, 2, true)
                        : '—'}
                    </span>
                  </span>
                </button>
              )
            })}
            {!watchlist.length ? (
              <div className="currency-watch-empty">
                <Search size={18} />
                <span>Nenhuma moeda encontrada para “{search}”.</span>
              </div>
            ) : null}
          </div>
        </article>

        <article className="panel span-7 currency-history">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Histórico</span>
              <h2>
                {selectedMeta.flag} {selectedMeta.name}
              </h2>
              <p>
                Cotação de compra em reais nos últimos {range} dias.
              </p>
            </div>
            <SegmentedControl
              ariaLabel="Período do histórico"
              size="sm"
              value={range}
              onChange={setRange}
              options={RANGES}
            />
          </header>

          <div className="currency-history-stats">
            <div>
              <span>Compra agora</span>
              <strong>{selectedQuote ? formatRate(selectedQuote.bid) : '—'}</strong>
            </div>
            <div>
              <span>Máxima</span>
              <strong>{historyStats ? formatRate(historyStats.max) : '—'}</strong>
            </div>
            <div>
              <span>Mínima</span>
              <strong>{historyStats ? formatRate(historyStats.min) : '—'}</strong>
            </div>
            <div>
              <span>Variação</span>
              <strong
                className={
                  historyStats
                    ? historyStats.change >= 0
                      ? 'positive'
                      : 'negative'
                    : ''
                }
              >
                {historyStats ? formatPercent(historyStats.change, 2, true) : '—'}
              </strong>
            </div>
          </div>

          <div className="currency-history-chart">
            {historyLoading ? (
              <div className="currency-chart-loading">
                <RefreshCw size={20} className="spin-icon" />
                <span>Carregando histórico…</span>
              </div>
            ) : history.length ? (
              <FinancialChart
                data={history}
                type="area"
                xKey="label"
                series={[{ key: 'value', label: selectedMeta.code, color: GOLD, kind: 'area' }]}
                height={400}
                formatValue={(value) => formatRate(value)}
                tableColumns={[
                  { key: 'label', label: 'Data', align: 'left' },
                  {
                    key: 'value',
                    label: `1 ${selectedMeta.code}`,
                    align: 'right',
                    format: (value) => formatRate(Number(value)),
                  },
                ]}
                emptyTitle="Histórico indisponível"
                emptyDescription="O provedor de cotações não retornou dados para esta moeda."
              />
            ) : (
              <EmptyState
                compact
                icon={<LineChart size={20} />}
                title={historyError ? 'Histórico indisponível' : 'Sem pontos no período'}
                description={
                  historyError ??
                  'Escolha outra moeda ou um período diferente para visualizar a série.'
                }
              />
            )}
          </div>

          <footer className="currency-history-foot">
            <span>
              <Globe2 size={12} /> Fonte: {source ? SOURCE_LABELS[source] : '—'}
            </span>
            <span>
              {selectedQuote?.updatedAt
                ? `Cotação de ${new Date(selectedQuote.updatedAt).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : 'Sem horário de atualização'}
            </span>
          </footer>
        </article>
      </section>

      <section className="panel currency-table-panel">
        <header className="panel-header">
          <div>
            <span className="eyebrow">Mesa de câmbio</span>
            <h2>Todas as cotações</h2>
            <p>Comparativo em reais, com máxima, mínima e variação do dia.</p>
          </div>
          <div className="currency-table-legend">
            <span>
              <TrendingUp size={12} className="positive" /> subiu frente ao real
            </span>
            <span>
              <TrendingDown size={12} className="negative" /> caiu frente ao real
            </span>
          </div>
        </header>
        <div className="table-wrap">
          <table className="data-table currency-table">
            <thead>
              <tr>
                <th>Moeda</th>
                <th className="align-right">Compra</th>
                <th className="align-right">Variação</th>
                <th className="align-right">Máxima</th>
                <th className="align-right">Mínima</th>
                <th className="align-right">Atualizado</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {CURRENCIES.map((currency) => {
                const quote = quotes[currency.code]
                const tone = changeTone(quote?.pctChange)
                return (
                  <tr
                    key={currency.code}
                    className={selected === currency.code ? 'currency-row-active' : ''}
                  >
                    <td>
                      <div className="currency-table-name">
                        <span className="currency-flag currency-flag-sm">{currency.flag}</span>
                        <div>
                          <strong>{currency.code}</strong>
                          <span>{currency.name}</span>
                        </div>
                      </div>
                    </td>
                    <td className="align-right table-number table-strong">
                      {quote ? formatRate(quote.bid) : '—'}
                    </td>
                    <td className={`align-right table-number currency-change currency-change-${tone}`}>
                      {typeof quote?.pctChange === 'number'
                        ? formatPercent(quote.pctChange, 2, true)
                        : '—'}
                    </td>
                    <td className="align-right table-number">
                      {quote?.high ? formatRate(quote.high) : <span className="muted">—</span>}
                    </td>
                    <td className="align-right table-number">
                      {quote?.low ? formatRate(quote.low) : <span className="muted">—</span>}
                    </td>
                    <td className="align-right table-number currency-table-time">
                      {quote?.updatedAt
                        ? new Date(quote.updatedAt).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'}
                    </td>
                    <td className="align-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        iconRight={<ArrowRight size={12} />}
                        onClick={() => chooseCurrency(currency.code)}
                      >
                        Analisar
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <footer className="currency-table-foot">
          <span>
            <Sparkles size={12} /> Cotações atualizadas automaticamente a cada 60 segundos.
          </span>
          <span>Dados apenas informativos — não constituem recomendação financeira.</span>
        </footer>
      </section>
    </div>
  )
}
