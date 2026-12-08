import { useMemo, useState, type CSSProperties } from 'react'
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  CalendarDays,
  Download,
  Flag,
  PiggyBank,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { FinancialChart } from '../components/charts/FinancialChart'
import { SavingsGoalModal } from '../components/modals/SavingsGoalModal'
import { SavingsMovementModal } from '../components/modals/SavingsMovementModal'
import { SavingsIcon } from '../components/savings/SavingsIcon'
import { ActionMenu } from '../components/ui/ActionMenu'
import { Badge } from '../components/ui/Badges'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { KpiCard } from '../components/ui/KpiCard'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { useToast } from '../components/ui/Toast'
import { useFinance } from '../context/FinanceContext'
import { exportSavingsCsv } from '../lib/backup'
import { currentMonthKey, formatDate, monthLabel } from '../lib/dates'
import { formatCurrency, formatMonthsLabel, formatPercent } from '../lib/format'
import {
  getNearestSavingsGoal,
  getSavingsGoalMetrics,
  getSavingsNetForMonth,
  getSavingsSeries,
} from '../lib/savings'
import type { PageKey, SavingsGoal, SavingsMovementType } from '../types'

interface SavingsPageProps {
  onNavigate: (page: PageKey) => void
}

const EMERALD = '#10B981'
const GOLD = '#F59E0B'
const BLUE = '#3B82F6'
const CYAN = '#06B6D4'

export function SavingsPage({ onNavigate }: SavingsPageProps) {
  const { data, dispatch, savingsTotal, savingsTarget } = useFinance()
  const { notify } = useToast()
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null)
  const [movementOpen, setMovementOpen] = useState(false)
  const [movementGoalId, setMovementGoalId] = useState<string | undefined>(undefined)
  const [movementType, setMovementType] = useState<SavingsMovementType>('aporte')
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null)

  const goals = data.savingsGoals
  const movements = data.savingsMovements
  const currentMonth = currentMonthKey()

  const goalMetrics = useMemo(
    () =>
      goals
        .map((goal) => ({ goal, metrics: getSavingsGoalMetrics(goal, movements) }))
        .sort((a, b) => b.metrics.saved - a.metrics.saved),
    [goals, movements],
  )

  const completedCount = goalMetrics.filter((entry) => entry.metrics.completed).length
  const remainingTotal = Math.max(0, savingsTarget - savingsTotal)
  const monthNet = getSavingsNetForMonth(movements, currentMonth)
  const series = useMemo(() => getSavingsSeries(goals, movements, 6), [goals, movements])
  const nearest = useMemo(() => getNearestSavingsGoal(goals, movements), [goals, movements])
  const allocation = goalMetrics
    .filter((entry) => entry.metrics.saved > 0)
    .map((entry) => ({
      name: entry.goal.name,
      value: entry.metrics.saved,
      color: entry.goal.color,
    }))

  const recentMovements = useMemo(() => {
    const goalName = new Map(goals.map((goal) => [goal.id, goal]))
    return [...movements]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10)
      .map((movement) => ({
        movement,
        goal: goalName.get(movement.goalId),
        metrics:
          goalName.get(movement.goalId) !== undefined
            ? getSavingsGoalMetrics(goalName.get(movement.goalId)!, movements)
            : undefined,
      }))
  }, [goals, movements])

  const sparkSaved = series.map((point) => point.guardado)
  const sparkAportes = series.map((point) => point.aportes)
  const flowSeries = series.map((point) => ({
    ...point,
    saldo: point.aportes - point.resgates,
  }))
  const progressPct = savingsTarget > 0 ? (savingsTotal / savingsTarget) * 100 : 0

  const openNewGoal = () => {
    setEditingGoal(null)
    setGoalModalOpen(true)
  }

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal)
    setGoalModalOpen(true)
  }

  const openMovement = (goalId?: string, type: SavingsMovementType = 'aporte') => {
    setMovementGoalId(goalId)
    setMovementType(type)
    setMovementOpen(true)
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    dispatch({ type: 'DELETE_SAVINGS_GOAL', id: deleteTarget.id })
    notify('Meta removida junto com os seus movimentos.', 'info')
    setDeleteTarget(null)
  }

  return (
    <div className="page savings-page">
      <PageHeader
        kicker="Metas & caixinhas"
        title="Poupança"
        subtitle="Separe o seu dinheiro por objetivo, acompanhe cada aporte e saiba exatamente quanto falta para realizar."
        meta={
          <div className="page-meta-group">
            <span className="page-meta-chip">
              <PiggyBank size={13} /> {formatCurrency(savingsTotal)} guardados
            </span>
            <span className="page-meta-chip">
              <Target size={13} /> {goals.length} {goals.length === 1 ? 'meta ativa' : 'metas ativas'}
            </span>
            {completedCount > 0 ? (
              <span className="page-meta-chip">
                <Sparkles size={13} /> {completedCount} concluída{completedCount > 1 ? 's' : ''}
              </span>
            ) : null}
          </div>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={16} />}
              onClick={() => {
                if (!goals.length) {
                  notify('Crie uma meta para exportar a poupança.', 'info')
                  return
                }
                exportSavingsCsv(data)
                notify('Metas e aportes exportados em CSV.')
              }}
            >
              Exportar
            </Button>
            <Button
              variant="secondary"
              icon={<ArrowDownToLine size={16} />}
              onClick={() => openMovement()}
              disabled={!goals.length}
            >
              Registrar movimento
            </Button>
            <Button variant="primary" icon={<Plus size={16} />} onClick={openNewGoal}>
              Nova meta
            </Button>
          </>
        }
      />

      <section className="kpi-grid kpi-grid-savings" aria-label="Indicadores da poupança">
        <KpiCard
          label="Total guardado"
          value={formatCurrency(savingsTotal)}
          icon={PiggyBank}
          accent={EMERALD}
          valueTone="positive"
          delta={{
            label: formatPercent(progressPct, 0),
            tone: progressPct >= 100 ? 'positive' : 'neutral',
          }}
          footnote={`de ${formatCurrency(savingsTarget)} planejados`}
          sparkData={sparkSaved}
        />
        <KpiCard
          label="Aportes do mês"
          value={formatCurrency(monthNet.aportes)}
          icon={ArrowDownToLine}
          accent={BLUE}
          footnote={
            monthNet.resgates > 0
              ? `${formatCurrency(monthNet.resgates)} resgatados em ${monthLabel(currentMonth, 'long')}`
              : 'nenhum resgate neste mês'
          }
          sparkData={sparkAportes}
        />
        <KpiCard
          label="Falta para concluir"
          value={formatCurrency(remainingTotal)}
          icon={Target}
          accent={GOLD}
          valueTone="gold"
          footnote={
            nearest
              ? `próxima meta: ${nearest.goal.name}`
              : completedCount === goals.length && goals.length > 0
                ? 'todas as metas concluídas'
                : 'crie uma meta para começar'
          }
          sparkData={sparkSaved.map((value) => Math.max(0, savingsTarget - value))}
        />
        <KpiCard
          label="Metas concluídas"
          value={`${completedCount} de ${goals.length}`}
          icon={Flag}
          accent={CYAN}
          footnote={`${formatPercent(progressPct, 0)} do objetivo total`}
          sparkData={goalMetrics.map((entry) => entry.metrics.progress)}
        />
      </section>

      {nearest ? (
        <section
          className="savings-spotlight"
          aria-label="Próxima meta em destaque"
          style={{ '--goal-color': nearest.goal.color } as CSSProperties}
        >
          <span className="savings-spotlight-icon">
            <SavingsIcon name={nearest.goal.icon} size={22} />
          </span>
          <div className="savings-spotlight-copy">
            <span className="eyebrow">Próxima conquista</span>
            <strong>{nearest.goal.name}</strong>
            <span>
              {formatCurrency(nearest.metrics.saved)} de {formatCurrency(nearest.goal.targetAmount)} ·{' '}
              {formatPercent(nearest.metrics.progress, 0)} concluído
            </span>
          </div>
          <div className="savings-spotlight-plan">
            <span>Plano sugerido</span>
            <strong>
              {nearest.metrics.monthlyNeeded
                ? `${formatCurrency(nearest.metrics.monthlyNeeded)}/mês`
                : 'sem prazo definido'}
            </strong>
            <span>
              {nearest.metrics.monthsLeft !== null
                ? `${formatMonthsLabel(nearest.metrics.monthsLeft)} até ${formatDate(
                    nearest.goal.targetDate!,
                    'MMM yyyy',
                  )}`
                : 'defina uma data alvo para projetar'}
            </span>
          </div>
          <Button
            variant="soft"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => openMovement(nearest.goal.id, 'aporte')}
          >
            Aportar agora
          </Button>
        </section>
      ) : null}

      <section className="panel savings-goals-panel">
        <header className="panel-header">
          <div>
            <span className="eyebrow">Caixinhas</span>
            <h2>Suas metas de poupança</h2>
            <p>Valores guardados, prazos e aportes necessários para cada objetivo.</p>
          </div>
          <Badge tone={completedCount ? 'positive' : 'info'} dot>
            {goals.length - completedCount} em andamento
          </Badge>
        </header>

        {goals.length ? (
          <div className="savings-goal-grid">
            {goalMetrics.map(({ goal, metrics }) => {
              const tone =
                metrics.completed ? 'positive' : metrics.progress >= 70 ? 'warning' : 'neutral'
              return (
                <article
                  className="savings-goal-card"
                  key={goal.id}
                  style={{ '--goal-color': goal.color } as CSSProperties}
                >
                  <div className="savings-goal-top">
                    <span className="savings-goal-badge">
                      <SavingsIcon name={goal.icon} size={18} />
                    </span>
                    <div className="savings-goal-heading">
                      <strong>{goal.name}</strong>
                      <span>
                        {goal.targetDate
                          ? `Até ${formatDate(goal.targetDate, "MMM 'de' yyyy")}`
                          : 'Sem prazo definido'}
                      </span>
                    </div>
                    <ActionMenu
                      items={[
                        {
                          label: 'Registrar aporte',
                          icon: <ArrowDownToLine size={14} />,
                          onClick: () => openMovement(goal.id, 'aporte'),
                        },
                        {
                          label: 'Registrar resgate',
                          icon: <ArrowUpFromLine size={14} />,
                          onClick: () => openMovement(goal.id, 'resgate'),
                        },
                        {
                          label: 'Editar meta',
                          icon: <Sparkles size={14} />,
                          divider: true,
                          onClick: () => openEditGoal(goal),
                        },
                        {
                          label: 'Excluir meta',
                          tone: 'danger',
                          onClick: () => setDeleteTarget(goal),
                        },
                      ]}
                    />
                  </div>

                  <div className="savings-goal-amounts">
                    <strong>{formatCurrency(metrics.saved)}</strong>
                    <span>de {formatCurrency(goal.targetAmount)}</span>
                  </div>

                  <ProgressBar
                    value={metrics.progress}
                    color={goal.color}
                    tone={metrics.completed ? 'positive' : metrics.progress >= 70 ? 'warning' : 'neutral'}
                  />

                  <div className="savings-goal-meta">
                    <span className={`savings-goal-pct ${metrics.completed ? 'positive' : ''}`}>
                      {formatPercent(metrics.progress, 0)}
                    </span>
                    {metrics.completed ? (
                      <Badge tone="positive" dot>
                        Concluída
                      </Badge>
                    ) : (
                      <span>faltam {formatCurrency(metrics.remaining)}</span>
                    )}
                  </div>

                  <div className="savings-goal-plan">
                    <CalendarDays size={13} />
                    <span>
                      {metrics.monthsLeft !== null && metrics.monthsLeft > 0
                        ? `${formatCurrency(metrics.monthlyNeeded ?? 0)}/mês por ${formatMonthsLabel(
                            metrics.monthsLeft,
                          )}`
                        : metrics.completed
                          ? 'Objetivo alcançado — celebre!'
                          : 'Aportes livres, sem data alvo'}
                    </span>
                  </div>

                  <div className="savings-goal-actions">
                    <Button
                      variant="soft"
                      size="sm"
                      icon={<ArrowDownToLine size={14} />}
                      onClick={() => openMovement(goal.id, 'aporte')}
                    >
                      Aportar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<ArrowUpFromLine size={14} />}
                      onClick={() => openMovement(goal.id, 'resgate')}
                      disabled={metrics.saved <= 0}
                    >
                      Resgatar
                    </Button>
                    <span className={`savings-goal-tone savings-goal-tone-${tone}`} aria-hidden="true" />
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <EmptyState
            title="Sua primeira meta começa aqui"
            description="Crie caixinhas para reserva de emergência, viagens, entrada do imóvel ou qualquer plano que mereça prioridade."
            icon={<PiggyBank size={22} />}
            action={
              <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={openNewGoal}>
                Criar primeira meta
              </Button>
            }
          />
        )}
      </section>

      <section className="dashboard-grid">
        <article className="panel span-7 savings-chart-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Fluxo</span>
              <h2>Aportes e resgates</h2>
              <p>O que entrou e saiu da poupança em cada mês, com o saldo líquido.</p>
            </div>
            <Badge tone="info">6 meses</Badge>
          </header>
          <div className="savings-chart-body">
            <FinancialChart
              data={flowSeries}
              type="bar"
              xKey="label"
              series={[
                { key: 'aportes', label: 'Aportes', color: BLUE, kind: 'bar' },
                { key: 'resgates', label: 'Resgates', color: GOLD, kind: 'bar' },
                { key: 'saldo', label: 'Saldo do mês', color: EMERALD, kind: 'line' },
              ]}
              tableColumns={[
                { key: 'label', label: 'Mês', align: 'left' },
                {
                  key: 'aportes',
                  label: 'Aportes',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
                {
                  key: 'resgates',
                  label: 'Resgates',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
                {
                  key: 'saldo',
                  label: 'Saldo',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
              ]}
              emptyTitle="Histórico ainda não disponível"
              emptyDescription="Registre aportes para acompanhar a evolução da sua poupança."
            />
          </div>
        </article>

        <article className="panel span-5 savings-chart-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Distribuição</span>
              <h2>Onde está guardado</h2>
              <p>Participação de cada meta no total da sua poupança.</p>
            </div>
          </header>
          <div className="savings-chart-body">
            <FinancialChart
              data={allocation}
              type="donut"
              xKey="name"
              series={[{ key: 'value', label: 'Guardado', color: EMERALD }]}
              donut={{
                nameKey: 'name',
                valueKey: 'value',
                colorKey: 'color',
                centerLabel: 'Poupança',
              }}
              colorByCategory
              height={248}
              tableColumns={[
                { key: 'name', label: 'Meta', align: 'left' },
                {
                  key: 'value',
                  label: 'Guardado',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
              ]}
              emptyTitle="Nenhum valor guardado"
              emptyDescription="Faça o primeiro aporte para ver a distribuição entre as metas."
            />
          </div>
        </article>
      </section>

      <section className="panel savings-movements-panel">
        <header className="panel-header">
          <div>
            <span className="eyebrow">Histórico</span>
            <h2>Movimentações recentes</h2>
            <p>Aportes e resgates registrados nas suas caixinhas.</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            iconRight={<ArrowRight size={14} />}
            onClick={() => onNavigate('overview')}
          >
            Ver visão geral
          </Button>
        </header>

        {recentMovements.length ? (
          <>
            <div className="table-wrap savings-movements-table-wrap">
              <table className="data-table savings-movements-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Meta</th>
                    <th>Tipo</th>
                    <th>Observação</th>
                    <th className="align-right">Valor</th>
                    <th className="align-right">Saldo da meta</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMovements.map(({ movement, goal, metrics }) => (
                    <tr key={movement.id}>
                      <td className="table-date">{formatDate(movement.date, 'dd MMM yy')}</td>
                      <td>
                        <span className="savings-movement-goal">
                          <span
                            className="savings-movement-dot"
                            style={{ backgroundColor: goal?.color ?? 'var(--gold)' }}
                          />
                          <span className="table-primary">{goal?.name ?? 'Meta removida'}</span>
                        </span>
                      </td>
                      <td>
                        <Badge tone={movement.type === 'aporte' ? 'positive' : 'warning'} dot>
                          {movement.type === 'aporte' ? 'Aporte' : 'Resgate'}
                        </Badge>
                      </td>
                      <td className="savings-movement-notes">
                        {movement.notes || <span className="muted">—</span>}
                      </td>
                      <td
                        className={`align-right table-number table-strong ${
                          movement.type === 'aporte' ? 'positive' : 'negative'
                        }`}
                      >
                        {movement.type === 'aporte' ? '+' : '−'} {formatCurrency(movement.amount)}
                      </td>
                      <td className="align-right table-number">
                        {metrics ? formatCurrency(metrics.saved) : <span className="muted">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="savings-mobile-movements">
              {recentMovements.map(({ movement, goal, metrics }) => (
                <li className="savings-mobile-movement" key={movement.id}>
                  <div className="savings-mobile-movement-head">
                    <span className="savings-movement-goal">
                      <span
                        className="savings-movement-dot"
                        style={{ backgroundColor: goal?.color ?? 'var(--gold)' }}
                      />
                      <strong>{goal?.name ?? 'Meta removida'}</strong>
                    </span>
                    <span
                      className={`savings-mobile-amount ${
                        movement.type === 'aporte' ? 'positive' : 'negative'
                      }`}
                    >
                      {movement.type === 'aporte' ? '+' : '−'} {formatCurrency(movement.amount)}
                    </span>
                  </div>
                  <div className="savings-mobile-movement-foot">
                    <span className="savings-mobile-date">
                      {formatDate(movement.date, 'dd MMM yy')}
                    </span>
                    <Badge tone={movement.type === 'aporte' ? 'positive' : 'warning'} dot>
                      {movement.type === 'aporte' ? 'Aporte' : 'Resgate'}
                    </Badge>
                    <span className="savings-mobile-balance">
                      Saldo {metrics ? formatCurrency(metrics.saved) : '—'}
                    </span>
                  </div>
                  {movement.notes ? (
                    <p className="savings-mobile-notes">{movement.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="panel-empty">
            <TrendingUp size={22} />
            <strong>Nenhuma movimentação ainda</strong>
            <span>Registre um aporte para começar a construir o histórico da sua poupança.</span>
            {goals.length ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => openMovement(goals[0]?.id, 'aporte')}
              >
                Registrar aporte
              </Button>
            ) : null}
          </div>
        )}
      </section>

      <SavingsGoalModal
        open={goalModalOpen}
        goal={editingGoal}
        onClose={() => {
          setGoalModalOpen(false)
          setEditingGoal(null)
        }}
      />
      <SavingsMovementModal
        open={movementOpen}
        goalId={movementGoalId}
        initialType={movementType}
        onClose={() => {
          setMovementOpen(false)
          setMovementGoalId(undefined)
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir meta?"
        description={
          deleteTarget
            ? `A meta "${deleteTarget.name}" e todos os seus aportes e resgates serão removidos definitivamente.`
            : ''
        }
        confirmLabel="Excluir meta"
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <div className="savings-footnote">
        <Wallet size={13} />
        <span>
          Saldo das metas calculado como valor inicial + aportes − resgates. A poupança não é
          contabilizada duas vezes no patrimônio líquido.
        </span>
      </div>
    </div>
  )
}
