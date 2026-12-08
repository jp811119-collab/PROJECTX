import {
  AreaChart,
  BarChart3,
  LineChart,
  PieChart,
  RotateCcw,
  SlidersHorizontal,
  Table2,
} from 'lucide-react'
import {
  CHART_TYPE_LABELS,
  PERIODS,
  WIDGET_DEFINITIONS,
} from '../../config'
import { useWidgets } from '../../context/WidgetContext'
import type { ChartType, PageKey, WidgetDefinition } from '../../types'
import { Button } from '../ui/Button'
import { Select } from '../ui/Field'
import { Drawer } from '../ui/Modal'
import { Switch } from '../ui/Switch'

const TYPE_ICONS: Record<ChartType, typeof BarChart3> = {
  bar: BarChart3,
  line: LineChart,
  area: AreaChart,
  donut: PieChart,
  table: Table2,
}

const PAGE_LABELS: Record<Exclude<PageKey, 'settings'>, string> = {
  overview: 'Visão Geral',
  expenses: 'Gastos',
  savings: 'Poupança',
  investments: 'Investimentos',
  currencies: 'Câmbio',
}

interface CustomizeDrawerProps {
  page: Exclude<PageKey, 'settings'> | null
  onClose: () => void
}

function WidgetConfigRow({ widget }: { widget: WidgetDefinition }) {
  const { settings, updateWidget } = useWidgets()
  const setting = settings[widget.id]
  if (!setting) return null
  const TypeIcon = TYPE_ICONS[setting.type]
  return (
    <div className={`widget-config ${setting.enabled ? '' : 'widget-config-disabled'}`.trim()}>
      <div className="widget-config-head">
        <div className="widget-config-icon">
          <TypeIcon size={17} />
        </div>
        <div className="widget-config-copy">
          <strong>{widget.title}</strong>
          <span>{widget.description}</span>
        </div>
        <Switch
          checked={setting.enabled}
          onChange={(enabled) => updateWidget(widget.id, { enabled })}
          label={`Exibir ${widget.title}`}
        />
      </div>
      {setting.enabled ? (
        <div className="widget-config-controls">
          <label className="mini-field">
            <span>Visualização</span>
            <Select
              value={setting.type}
              onChange={(event) =>
                updateWidget(widget.id, { type: event.target.value as ChartType })
              }
              aria-label={`Tipo do gráfico ${widget.title}`}
            >
              {widget.types.map((type) => (
                <option value={type} key={type}>
                  {CHART_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
          </label>
          {widget.supportsPeriod ? (
            <label className="mini-field">
              <span>Período</span>
              <Select
                value={setting.period}
                onChange={(event) =>
                  updateWidget(widget.id, {
                    period: event.target.value as typeof setting.period,
                  })
                }
                aria-label={`Período do gráfico ${widget.title}`}
              >
                {PERIODS.map((period) => (
                  <option value={period.value} key={period.value}>
                    {period.label}
                  </option>
                ))}
              </Select>
            </label>
          ) : (
            <div className="mini-field mini-field-static">
              <span>Período</span>
              <div className="mini-static-value">Posição atual</div>
            </div>
          )}
          {widget.supportsStacked ? (
            <label className="widget-inline-toggle">
              <span>Barras empilhadas</span>
              <Switch
                checked={Boolean(setting.stacked)}
                onChange={(stacked) => updateWidget(widget.id, { stacked })}
                label={`Empilhar barras de ${widget.title}`}
                disabled={setting.type !== 'bar'}
              />
            </label>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function CustomizeDrawer({ page, onClose }: CustomizeDrawerProps) {
  const { settings, resetPage } = useWidgets()
  if (!page) return null
  const widgets = WIDGET_DEFINITIONS.filter((widget) => widget.page === page)
  const groups = Array.from(new Set(widgets.map((widget) => widget.group ?? 'Gráficos')))
  const activeCount = widgets.filter((widget) => settings[widget.id]?.enabled).length

  return (
    <Drawer
      open={Boolean(page)}
      onClose={onClose}
      title="Personalizar gráficos"
      description="Escolha o que exibir, a visualização e o período de cada análise."
      eyebrow={PAGE_LABELS[page]}
      footer={
        <div className="drawer-footer-actions">
          <Button
            variant="ghost"
            icon={<RotateCcw size={15} />}
            onClick={() => resetPage(page)}
          >
            Restaurar padrão
          </Button>
          <Button variant="primary" onClick={onClose}>
            Concluir
          </Button>
        </div>
      }
    >
      <div className="widget-summary">
        <span className="widget-summary-icon">
          <SlidersHorizontal size={16} />
        </span>
        <span>
          <strong>{activeCount} de {widgets.length}</strong> gráficos ativos
        </span>
      </div>
      {groups.map((group) => (
        <section className="widget-group" key={group}>
          <h3>{group}</h3>
          <div className="widget-group-list">
            {widgets
              .filter((widget) => (widget.group ?? 'Gráficos') === group)
              .map((widget) => (
                <WidgetConfigRow widget={widget} key={widget.id} />
              ))}
          </div>
        </section>
      ))}
      <p className="drawer-note">
        Suas preferências de visualização são salvas automaticamente neste navegador.
      </p>
    </Drawer>
  )
}
