import { useMemo, useState, type CSSProperties } from 'react'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Bitcoin,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  Coins,
  DollarSign,
  House,
  Landmark,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sprout,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { ChartWidget } from '../components/charts/ChartWidget'
import { FinancialChart } from '../components/charts/FinancialChart'
import { PerformanceChart } from '../components/charts/PerformanceChart'
import { InvestmentModal } from '../components/modals/InvestmentModal'
import { MovementModal } from '../components/modals/MovementModal'
import { UsdRateModal } from '../components/modals/UsdRateModal'
import { ActionMenu } from '../components/ui/ActionMenu'
import { Badge, ClassBadge } from '../components/ui/Badges'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { KpiCard } from '../components/ui/KpiCard'
import { PageHeader } from '../components/ui/PageHeader'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { useToast } from '../components/ui/Toast'
import {
  CLASS_FILTERS,
  getInvestmentClass,
} from '../config'
import { useFinance } from '../context/FinanceContext'
import {
  formatDate,
  getPeriodBounds,
  isDateInRange,
} from '../lib/dates'
import {
  getClassPerformance,
  getInvestmentAllocation,
  getInvestmentMetrics,
  getPortfolioHistorySeries,
  getProventosForInvestment,
  getProventosForPeriod,
  getProventosMonthlySeries,
  getProventosMonthlySeries as getProventsSeries,
  safeDivide,
  sum,
} from '../lib/finance'
import { formatCurrency, formatPercent, formatQuantity } from '../lib/format'
import type {
  Investment,
  InvestmentClass,
  MovementType,
  PeriodKey,
} from '../types'

interface InvestmentsPageProps {
  onCustomize: () => void
}

const CLASS_ICONS: Record<InvestmentClass, typeof Landmark> = {
  'renda-fixa': Landmark,
  lca: Sprout,
  lci: House,
  acoes: TrendingUp,
  fiis: Building2,
  cripto: Bitcoin,
}

const EMERALD = '#10B981'
const GOLD = '#F59E0B'
const BLUE = '#3B82F6'
const VIOLET = '#8B5CF6'
const RED = '#EF4444'
const CYAN = '#06B6D4'

type ClassFilter = 'all' | InvestmentClass

export function InvestmentsPage({ onCustomize }: InvestmentsPageProps) {
  const {
    data,
    dispatch,
    portfolio,
    investmentMetrics,
    proventosByInvestment,
  } = useFinance()
  const { notify } = useToast()
  const [classFilter, setClassFilter] = useState<ClassFilter>('all')
  const [search, setSearch] = useState('')
  const [cryptoCurrency, setCryptoCurrency] = useState<'BRL' | 'USD'>('BRL')
  const [investmentModalOpen, setInvestmentModalOpen] = useState(false)
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null)
  const [movementOpen, setMovementOpen] = useState(false)
  const [movementInvestmentId, setMovementInvestmentId] = useState<string | undefined>()
  const [movementType, setMovementType] = useState<MovementType>('aporte')
  const [deleteTarget, setDeleteTarget] = useState<Investment | null>(null)
  const [usdModalOpen, setUsdModalOpen] = useState(false)

  const usdRate = data.settings.usdRate
  const twelveMonthBounds = getPeriodBounds('12m')
  const proventos12m = getProventosForPeriod(data.movements, twelveMonthBounds.start, twelveMonthBounds.end)
  const proventoPayers = new Set(
    data.movements
      .filter((movement) => movement.type === 'provento' && movement.amount > 0)
      .map((movement) => movement.investmentId),
  ).size
  const proventos12mByInvestment = useMemo(() => {
    const map = new Map<string, number>()
    data.movements.forEach((movement) => {
      if (
        movement.type !== 'provento' ||
        !isDateInRange(movement.date, twelveMonthBounds.start, twelveMonthBounds.end)
      ) {
        return
      }
      map.set(movement.investmentId, (map.get(movement.investmentId) ?? 0) + movement.amount)
    })
    return map
  }, [data.movements, twelveMonthBounds.start, twelveMonthBounds.end])

  const cryptoMetrics = data.investments
    .filter((investment) => investment.class === 'cripto')
    .map((investment) => getInvestmentMetrics(investment, usdRate))
  const cryptoCurrent = sum(cryptoMetrics.map((metric) => metric.current))
  const cryptoCurrentUsd = sum(cryptoMetrics.map((metric) => metric.currentUsd))
  const cryptoShare = safeDivide(cryptoCurrent, portfolio.current) * 100
  const walletCrypto = sum(
    data.investments
      .filter((investment) => investment.class === 'cripto' && investment.custody === 'wallet')
      .map((investment) => getInvestmentMetrics(investment, usdRate).current),
  )

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: data.investments.length }
    data.investments.forEach((investment) => {
      map[investment.class] = (map[investment.class] ?? 0) + 1
    })
    return map
  }, [data.investments])

  const filteredInvestments = useMemo(() => {
    const term = search.trim().toLowerCase()
    return data.investments
      .filter((investment) => classFilter === 'all' || investment.class === classFilter)
      .filter((investment) => {
        if (!term) return true
        return (
          investment.name.toLowerCase().includes(term) ||
          investment.ticker.toLowerCase().includes(term) ||
          (investment.institution ?? '').toLowerCase().includes(term) ||
          (investment.sector ?? '').toLowerCase().includes(term) ||
          (investment.segment ?? '').toLowerCase().includes(term)
        )
      })
      .sort((a, b) => {
        const valueA = investmentMetrics.get(a.id)?.current ?? 0
        const valueB = investmentMetrics.get(b.id)?.current ?? 0
        return valueB - valueA
      })
  }, [data.investments, classFilter, search, investmentMetrics])

  const filteredCurrent = sum(
    filteredInvestments.map((investment) => investmentMetrics.get(investment.id)?.current ?? 0),
  )

  const portfolioHistory = data.portfolioHistory
  const proventsSeries = getProventsSeries(data.movements, '6m')
  const totalReturnSpark = portfolioHistory.map((point) =>
    safeDivide(point.value - point.invested, point.invested) * 100,
  )
  const cryptoMode = classFilter === 'cripto' && cryptoCurrency === 'USD'
  const tableCurrency: 'BRL' | 'USD' = cryptoMode ? 'USD' : 'BRL'

  const openNewInvestment = () => {
    setEditingInvestment(null)
    setInvestmentModalOpen(true)
  }

  const openEditInvestment = (investment: Investment) => {
    setEditingInvestment(investment)
    setInvestmentModalOpen(true)
  }

  const openMovement = (investmentId?: string, type: MovementType = 'aporte') => {
    setMovementInvestmentId(investmentId)
    setMovementType(type)
    setMovementOpen(true)
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    dispatch({ type: 'DELETE_INVESTMENT', id: deleteTarget.id })
    notify('Posição removida da carteira.', 'info')
    setDeleteTarget(null)
  }

  const selectedFilter = CLASS_FILTERS.find((filter) => filter.key === classFilter)
  const initialClass: InvestmentClass =
    classFilter !== 'all' ? classFilter : 'renda-fixa'

  const buildInvestmentActions = (investment: Investment) => [
    {
      label: 'Registrar aporte',
      icon: <ArrowDownToLine size={14} />,
      onClick: () => openMovement(investment.id, 'aporte'),
    },
    {
      label: 'Registrar resgate',
      icon: <ArrowUpFromLine size={14} />,
      onClick: () => openMovement(investment.id, 'resgate'),
    },
    {
      label: 'Registrar provento',
      icon: <Coins size={14} />,
      onClick: () => openMovement(investment.id, 'provento'),
    },
    {
      label: 'Editar posição',
      icon: <Pencil size={14} />,
      onClick: () => openEditInvestment(investment),
      divider: true,
    },
    {
      label: 'Excluir posição',
      icon: <Trash2 size={14} />,
      tone: 'danger' as const,
      onClick: () => setDeleteTarget(investment),
    },
  ]

  const renderAssetDetail = (investment: Investment) => (
    <>
      {investment.class === 'renda-fixa' ||
      investment.class === 'lca' ||
      investment.class === 'lci' ? (
        <>
          {investment.institution} ·{' '}
          {investment.indexer === 'cdi'
            ? `${investment.rate}% do CDI`
            : investment.indexer === 'prefixado'
              ? `${investment.rate}% a.a.`
              : investment.indexer === 'ipca'
                ? `IPCA + ${investment.rate}%`
                : `Selic + ${investment.rate}%`}
          {investment.maturityDate
            ? ` · venc. ${formatDate(investment.maturityDate, 'MMM yy')}`
            : ''}
        </>
      ) : investment.class === 'fiis' ? (
        <>
          {investment.segment} · {formatQuantity(investment.quantity ?? 0)} cotas · DY{' '}
          {formatPercent(
            investment.currentPrice
              ? ((investment.lastYield ?? 0) / investment.currentPrice) * 100
              : 0,
            2,
          )}
          /mês
        </>
      ) : investment.class === 'acoes' ? (
        <>
          {investment.sector} · {formatQuantity(investment.quantity ?? 0)} ações · PM{' '}
          {formatCurrency(investment.averagePrice ?? 0)}
        </>
      ) : (
        <>
          {investment.custody === 'wallet' ? 'Carteira própria' : 'Exchange'} ·{' '}
          {formatQuantity(investment.quantity ?? 0)} {investment.ticker} ·{' '}
          {formatCurrency(investment.currentPriceUsd ?? 0, 'USD')}
        </>
      )}
    </>
  )

  return (
    <div className="page investments-page">
      <PageHeader
        kicker="Carteira multi-classe"
        title="Investimentos"
        subtitle="Renda fixa, LCA/LCI, ações, FIIs e cripto — com performance real e proventos consolidados."
        meta={
          <div className="page-meta-group">
            <span className="page-meta-chip">
              <ChartNoAxesCombined size={13} /> {data.investments.length} ativos em{' '}
              {Object.keys(counts).length - 1} classes
            </span>
            <button type="button" className="page-meta-chip page-meta-button" onClick={() => setUsdModalOpen(true)}>
              <DollarSign size={13} /> US$ 1 = {formatCurrency(usdRate)}
              <Pencil size={11} />
            </button>
          </div>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={<SlidersHorizontal size={16} />}
              onClick={onCustomize}
            >
              Personalizar
            </Button>
            <Button
              variant="secondary"
              icon={<ArrowDownToLine size={16} />}
              onClick={() => openMovement()}
              disabled={!data.investments.length}
            >
              Movimentação
            </Button>
            <Button variant="primary" icon={<Plus size={16} />} onClick={openNewInvestment}>
              Novo ativo
            </Button>
          </>
        }
      />

      <section className="kpi-grid kpi-grid-investments" aria-label="Indicadores da carteira">
        <KpiCard
          label="Total investido"
          value={formatCurrency(portfolio.current)}
          icon={ChartNoAxesCombined}
          accent={GOLD}
          valueTone="gold"
          delta={{
            label: formatPercent(portfolio.profitPct, 1, true),
            tone: portfolio.profit >= 0 ? 'positive' : 'negative',
          }}
          footnote="valor atual da carteira"
          sparkData={portfolioHistory.slice(-7).map((point) => point.value)}
        />
        <KpiCard
          label="Capital aportado"
          value={formatCurrency(portfolio.invested)}
          icon={Wallet}
          accent={BLUE}
          footnote={`custo médio de ${data.investments.length} posições`}
          sparkData={portfolioHistory.slice(-7).map((point) => point.invested)}
        />
        <KpiCard
          label="Resultado da carteira"
          value={formatCurrency(portfolio.profit)}
          icon={portfolio.profit >= 0 ? ArrowUpFromLine : ArrowDownToLine}
          accent={portfolio.profit >= 0 ? EMERALD : RED}
          valueTone={portfolio.profit >= 0 ? 'positive' : 'negative'}
          delta={{
            label: formatPercent(portfolio.profitPct, 1, true),
            tone: portfolio.profit >= 0 ? 'positive' : 'negative',
          }}
          footnote={`+ ${formatCurrency(portfolio.provents)} em proventos`}
          sparkData={portfolioHistory.slice(-7).map((point) => point.value - point.invested)}
        />
        <KpiCard
          label="Proventos · 12 meses"
          value={formatCurrency(proventos12m)}
          icon={Coins}
          accent={EMERALD}
          valueTone="positive"
          footnote={`${proventoPayers} ativos pagadores de renda`}
          sparkData={proventsSeries.slice(0, 6).map((entry) => entry.proventos)}
        />
        <KpiCard
          label="Retorno total"
          value={formatPercent(portfolio.totalReturnPct, 1, true)}
          icon={TrendingUp}
          accent={CYAN}
          delta={{
            label: formatCurrency(portfolio.totalReturn),
            tone: portfolio.totalReturn >= 0 ? 'positive' : 'negative',
          }}
          footnote="ganho de capital + proventos"
          sparkData={totalReturnSpark.slice(-7)}
        />
      </section>

      <section className="panel positions-panel">
        <div className="positions-filter-row">
          <div className="class-filter-tabs" role="tablist" aria-label="Filtrar por classe de ativo">
            {CLASS_FILTERS.map((filter) => {
              const investmentClass = filter.key !== 'all' ? getInvestmentClass(filter.key) : null
              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={classFilter === filter.key}
                  key={filter.key}
                  className={`class-filter-chip ${classFilter === filter.key ? 'class-filter-chip-active' : ''}`.trim()}
                  style={
                    investmentClass
                      ? ({
                          '--chip-color': investmentClass.color,
                        } as CSSProperties)
                      : undefined
                  }
                  onClick={() => setClassFilter(filter.key)}
                >
                  {investmentClass ? (
                    <span className="class-filter-dot" style={{ backgroundColor: investmentClass.color }} />
                  ) : null}
                  {filter.label}
                  <span className="class-filter-count">{counts[filter.key] ?? 0}</span>
                </button>
              )
            })}
          </div>
          <div className="positions-tools">
            <div className="search-field search-field-compact">
              <Search size={15} />
              <input
                type="search"
                placeholder="Buscar ativo..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Buscar ativo"
              />
            </div>
            {classFilter === 'cripto' ? (
              <SegmentedControl
                ariaLabel="Moeda de exibição dos criptoativos"
                size="sm"
                value={cryptoCurrency}
                onChange={setCryptoCurrency}
                options={[
                  { value: 'BRL', label: 'BRL' },
                  { value: 'USD', label: 'USD' },
                ]}
              />
            ) : null}
          </div>
        </div>

        {classFilter === 'cripto' ? (
          <div className="crypto-banner">
            <span className="crypto-banner-icon">
              <Bitcoin size={22} />
            </span>
            <div className="crypto-banner-copy">
              <span className="eyebrow">Exposição em cripto</span>
              <strong>{formatCurrency(cryptoCurrent)}</strong>
              <span>
                {formatCurrency(cryptoCurrentUsd, 'USD')} · {formatPercent(cryptoShare, 1)} da carteira
              </span>
            </div>
            <div className="crypto-banner-stat">
              <span>Em carteira própria</span>
              <strong>{formatCurrency(walletCrypto, 'BRL', { compact: true })}</strong>
            </div>
            <div className="crypto-banner-stat">
              <span>Cotação usada</span>
              <button type="button" onClick={() => setUsdModalOpen(true)}>
                {formatCurrency(usdRate)} <Pencil size={11} />
              </button>
            </div>
            <p>
              A performance em USD é exibida separada da variação cambial. Use o seletor de moeda
              na tabela para alternar entre BRL e USD.
            </p>
          </div>
        ) : null}

        {classFilter === 'lca' || classFilter === 'lci' ? (
          <div className="asset-info-banner">
            <span className="asset-info-icon">
              <Sprout size={18} />
            </span>
            <div>
              <strong>
                {classFilter === 'lca' ? 'LCA' : 'LCI'} — isenta de Imposto de Renda para pessoa física
              </strong>
              <span>
                O rendimento líquido é integral. Acompanhe carência, vencimento e taxa contratada na
                posição abaixo.
              </span>
            </div>
          </div>
        ) : null}

        <div className="positions-summary">
          <span>
            <strong>{filteredInvestments.length}</strong>{' '}
            {filteredInvestments.length === 1 ? 'posição' : 'posições'}
            {selectedFilter && classFilter !== 'all' ? ` em ${selectedFilter.label}` : ''}
          </span>
          <span>
            Valor atual <strong>{formatCurrency(filteredCurrent)}</strong>
          </span>
          {search ? <Badge tone="info">Busca: “{search}”</Badge> : null}
        </div>

        {filteredInvestments.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table investments-table">
              <thead>
                <tr>
                  <th>Ativo</th>
                  <th>Classe</th>
                  <th className="align-right">Aporte</th>
                  <th className="align-right">
                    Valor atual {tableCurrency === 'USD' ? '(US$)' : ''}
                  </th>
                  <th className="align-right">Resultado</th>
                  <th className="align-right">Rentab.</th>
                  <th className="align-right">DY 12m</th>
                  <th className="align-right">Proventos</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {filteredInvestments.map((investment) => {
                  const metrics = investmentMetrics.get(investment.id) ?? getInvestmentMetrics(investment, usdRate)
                  const classMeta = getInvestmentClass(investment.class)
                  const Icon = CLASS_ICONS[investment.class]
                  const proventos = proventosByInvestment.get(investment.id) ?? 0
                  const isCrypto = investment.class === 'cripto'
                  const investedDisplay =
                    isCrypto && tableCurrency === 'USD' ? metrics.investedUsd : metrics.invested
                  const currentDisplay =
                    isCrypto && tableCurrency === 'USD' ? metrics.currentUsd : metrics.current
                  const profitDisplay =
                    isCrypto && tableCurrency === 'USD' ? metrics.profitUsd : metrics.profit
                  const assetProventos12m = proventos12mByInvestment.get(investment.id) ?? 0
                  const dividendYield =
                    (investment.class === 'acoes' || investment.class === 'fiis') &&
                    metrics.current > 0 &&
                    assetProventos12m > 0
                      ? (assetProventos12m / metrics.current) * 100
                      : null
                  return (
                    <tr key={investment.id}>
                      <td>
                        <div className="asset-cell">
                          <span
                            className="asset-icon"
                            style={{
                              color: classMeta.color,
                              backgroundColor: `color-mix(in srgb, ${classMeta.color} 12%, transparent)`,
                            }}
                          >
                            <Icon size={17} />
                          </span>
                          <div className="asset-cell-copy">
                            <div className="asset-name-line">
                              <strong>{investment.name}</strong>
                              <span className="asset-ticker">{investment.ticker}</span>
                            </div>
                            <span className="asset-detail">
                              {renderAssetDetail(investment)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <ClassBadge label={classMeta.shortLabel} color={classMeta.color} />
                      </td>
                      <td className="align-right table-number">{formatCurrency(investedDisplay, tableCurrency)}</td>
                      <td className="align-right table-number table-strong">
                        {formatCurrency(currentDisplay, tableCurrency)}
                      </td>
                      <td
                        className={`align-right table-number ${
                          profitDisplay >= 0 ? 'positive' : 'negative'
                        }`}
                      >
                        {formatCurrency(profitDisplay, tableCurrency)}
                      </td>
                      <td className={`align-right table-number ${metrics.profitPct >= 0 ? 'positive' : 'negative'}`}>
                        {formatPercent(metrics.profitPct, 1, true)}
                      </td>
                      <td className="align-right table-number">
                        {dividendYield === null ? (
                          <span className="muted">—</span>
                        ) : (
                          formatPercent(dividendYield, 1)
                        )}
                      </td>
                      <td className="align-right table-number">
                        {proventos > 0 ? formatCurrency(proventos) : <span className="muted">—</span>}
                      </td>
                      <td className="align-right">
                        <ActionMenu items={buildInvestmentActions(investment)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <ul className="inv-mobile-list">
            {filteredInvestments.map((investment) => {
              const metrics =
                investmentMetrics.get(investment.id) ??
                getInvestmentMetrics(investment, usdRate)
              const classMeta = getInvestmentClass(investment.class)
              const Icon = CLASS_ICONS[investment.class]
              const proventos = proventosByInvestment.get(investment.id) ?? 0
              const isCrypto = investment.class === 'cripto'
              const investedDisplay =
                isCrypto && tableCurrency === 'USD' ? metrics.investedUsd : metrics.invested
              const currentDisplay =
                isCrypto && tableCurrency === 'USD' ? metrics.currentUsd : metrics.current
              const profitDisplay =
                isCrypto && tableCurrency === 'USD' ? metrics.profitUsd : metrics.profit
              const assetProventos12m = proventos12mByInvestment.get(investment.id) ?? 0
              const dividendYield =
                (investment.class === 'acoes' || investment.class === 'fiis') &&
                metrics.current > 0 &&
                assetProventos12m > 0
                  ? (assetProventos12m / metrics.current) * 100
                  : null
              return (
                <li className="inv-mobile-item" key={investment.id}>
                  <div className="inv-mobile-head">
                    <span
                      className="asset-icon"
                      style={{
                        color: classMeta.color,
                        backgroundColor: `color-mix(in srgb, ${classMeta.color} 12%, transparent)`,
                      }}
                    >
                      <Icon size={17} />
                    </span>
                    <div className="asset-cell-copy">
                      <div className="asset-name-line">
                        <strong>{investment.name}</strong>
                        <span className="asset-ticker">{investment.ticker}</span>
                      </div>
                      <span className="asset-detail">{renderAssetDetail(investment)}</span>
                    </div>
                    <span className="inv-mobile-menu">
                      <ActionMenu items={buildInvestmentActions(investment)} />
                    </span>
                  </div>
                  <div className="inv-mobile-values">
                    <div className="inv-mobile-value">
                      <span>Valor atual</span>
                      <strong>{formatCurrency(currentDisplay, tableCurrency)}</strong>
                    </div>
                    <div className="inv-mobile-value">
                      <span>Resultado</span>
                      <strong className={profitDisplay >= 0 ? 'positive' : 'negative'}>
                        {formatCurrency(profitDisplay, tableCurrency)}
                      </strong>
                    </div>
                    <div className="inv-mobile-value">
                      <span>Aporte</span>
                      <strong>{formatCurrency(investedDisplay, tableCurrency)}</strong>
                    </div>
                  </div>
                  <div className="inv-mobile-foot">
                    <ClassBadge label={classMeta.shortLabel} color={classMeta.color} />
                    <span className={metrics.profitPct >= 0 ? 'positive' : 'negative'}>
                      {formatPercent(metrics.profitPct, 1, true)}
                    </span>
                    {dividendYield !== null ? (
                      <span className="inv-mobile-proventos">
                        DY 12m {formatPercent(dividendYield, 1)}
                      </span>
                    ) : null}
                    {proventos > 0 ? (
                      <span className="inv-mobile-proventos">
                        Proventos {formatCurrency(proventos)}
                      </span>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
          </>
        ) : (
          <EmptyState
            title={
              data.investments.length
                ? 'Nenhum ativo encontrado'
                : 'Sua carteira começa aqui'
            }
            description={
              data.investments.length
                ? 'Ajuste a busca ou selecione outra classe de ativo.'
                : 'Adicione renda fixa, ações, FIIs ou criptomoedas para acompanhar sua evolução patrimonial.'
            }
            icon={<ChartNoAxesCombined size={22} />}
            action={
              <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={openNewInvestment}>
                Novo ativo
              </Button>
            }
          />
        )}
      </section>

      <section className="dashboard-grid">
        <ChartWidget widgetId="invest-allocation" className="span-5">
          {(setting) => {
            const allocation = getInvestmentAllocation(data.investments, usdRate)
            return (
              <FinancialChart
                data={allocation}
                type={setting.type}
                xKey="name"
                series={[{ key: 'value', label: 'Valor atual', color: GOLD }]}
                donut={{
                  nameKey: 'name',
                  valueKey: 'value',
                  colorKey: 'color',
                  centerLabel: 'Carteira',
                }}
                colorByCategory
                horizontal={setting.type === 'bar'}
                height={265}
                tableColumns={[
                  { key: 'name', label: 'Classe', align: 'left' },
                  {
                    key: 'value',
                    label: 'Valor atual',
                    align: 'right',
                    format: (value) => formatCurrency(Number(value)),
                  },
                  {
                    key: 'share',
                    label: 'Participação',
                    align: 'right',
                    format: (value) => formatPercent(Number(value), 1),
                  },
                ]}
                emptyTitle="Carteira vazia"
                emptyDescription="Adicione ativos para visualizar a alocação."
              />
            )
          }}
        </ChartWidget>

        <ChartWidget widgetId="invest-performance" className="span-7">
          {(setting) => (
            <PerformanceChart
              data={getClassPerformance(data.investments, usdRate)}
              type={setting.type}
            />
          )}
        </ChartWidget>

        <ChartWidget widgetId="invest-evolution" className="span-7">
          {(setting) => (
            <FinancialChart
              data={getPortfolioHistorySeries(data.portfolioHistory, setting.period)}
              type={setting.type}
              xKey="label"
              series={[
                { key: 'patrimonio', label: 'Valor da carteira', color: GOLD, kind: 'area' },
                { key: 'aportado', label: 'Total aportado', color: BLUE, kind: 'line' },
              ]}
              tableColumns={[
                { key: 'label', label: 'Mês', align: 'left' },
                {
                  key: 'aportado',
                  label: 'Aportado',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
                {
                  key: 'patrimonio',
                  label: 'Patrimônio',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
                {
                  key: 'ganho',
                  label: 'Ganho',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
              ]}
              emptyTitle="Histórico ainda não disponível"
              emptyDescription="Adicione posições para começar a acompanhar a evolução."
            />
          )}
        </ChartWidget>

        <ChartWidget widgetId="invest-provents" className="span-5">
          {(setting) => {
            const dataSeries = getProventosMonthlySeries(data.movements, setting.period)
            return (
              <FinancialChart
                data={dataSeries}
                type={setting.type}
                xKey="label"
                series={[
                  { key: 'proventos', label: 'Proventos recebidos', color: EMERALD, kind: 'bar' },
                  { key: 'projetado', label: 'Projeção', color: GOLD, kind: 'bar', dashed: true },
                ]}
                tableColumns={[
                  { key: 'label', label: 'Mês', align: 'left' },
                  {
                    key: 'proventos',
                    label: 'Recebido',
                    align: 'right',
                    format: (value) => formatCurrency(Number(value)),
                  },
                  {
                    key: 'projetado',
                    label: 'Projetado',
                    align: 'right',
                    format: (value) => formatCurrency(Number(value)),
                  },
                ]}
                emptyTitle="Nenhum provento registrado"
                emptyDescription="Registre dividendos, JCP e rendimentos pela carteira."
              />
            )
          }}
        </ChartWidget>
      </section>

      <InvestmentModal
        open={investmentModalOpen}
        investment={editingInvestment}
        initialClass={initialClass}
        onClose={() => {
          setInvestmentModalOpen(false)
          setEditingInvestment(null)
        }}
      />
      <MovementModal
        open={movementOpen}
        initialInvestmentId={movementInvestmentId}
        initialType={movementType}
        onClose={() => {
          setMovementOpen(false)
          setMovementInvestmentId(undefined)
        }}
      />
      <UsdRateModal open={usdModalOpen} onClose={() => setUsdModalOpen(false)} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir posição?"
        description={
          deleteTarget
            ? `A posição em ${deleteTarget.name} e suas movimentações serão removidas definitivamente da carteira.`
            : ''
        }
        confirmLabel="Excluir posição"
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
