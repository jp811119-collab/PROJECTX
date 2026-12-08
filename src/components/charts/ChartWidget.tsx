import type { ReactNode } from 'react'
import {
  AreaChart,
  BarChart3,
  Layers3,
  LineChart,
  PieChart,
  Table2,
} from 'lucide-react'
import { CHART_TYPE_LABELS, PERIODS, WIDGET_DEFINITIONS } from '../../config'
import { useWidgets } from '../../context/WidgetContext'
import type { ChartType, WidgetDefinition, WidgetSetting } from '../../types'
import { Select } from '../ui/Field'

const TYPE_ICONS: Record<ChartType, typeof BarChart3> = {
  bar: BarChart3,
  line: LineChart,
  area: AreaChart,
  donut: PieChart,
  table: Table2,
}

interface ChartWidgetProps {
  widgetId: string
  className?: string
  children: (setting: WidgetSetting, definition: WidgetDefinition) => ReactNode
}

export function ChartWidget({ widgetId, className = '', children }: ChartWidgetProps) {
  const { settings, updateWidget } = useWidgets()
  const definition = WIDGET_DEFINITIONS.find((widget) => widget.id === widgetId)
  const setting = settings[widgetId]
  if (!definition || !setting || !setting.enabled) return null

  return (
    <article className={`panel chart-panel ${className}`.trim()}>
      <header className="chart-header">
        <div className="chart-heading">
          <h2>{definition.title}</h2>
          <p>{definition.description}</p>
        </div>
        <div className="chart-controls">
          {definition.supportsPeriod ? (
            <Select
              className="chart-period-select"
              aria-label={`Período do gráfico ${definition.title}`}
              value={setting.period}
              onChange={(event) =>
                updateWidget(widgetId, { period: event.target.value as WidgetSetting['period'] })
              }
            >
              {PERIODS.map((period) => (
                <option value={period.value} key={period.value}>
                  {period.label}
                </option>
              ))}
            </Select>
          ) : null}
          {definition.supportsStacked && setting.type === 'bar' ? (
            <button
              type="button"
              className={`chart-icon-btn ${setting.stacked ? 'chart-icon-btn-active' : ''}`}
              aria-label={setting.stacked ? 'Desagrupar barras' : 'Empilhar barras'}
              title={setting.stacked ? 'Desagrupar barras' : 'Empilhar barras'}
              onClick={() => updateWidget(widgetId, { stacked: !setting.stacked })}
            >
              <Layers3 size={15} />
            </button>
          ) : null}
          <div className="chart-type-toggle" role="group" aria-label="Tipo de visualização">
            {definition.types.map((type) => {
              const Icon = TYPE_ICONS[type]
              return (
                <button
                  key={type}
                  type="button"
                  className={`chart-icon-btn ${setting.type === type ? 'chart-icon-btn-active' : ''}`}
                  aria-label={CHART_TYPE_LABELS[type]}
                  title={CHART_TYPE_LABELS[type]}
                  aria-pressed={setting.type === type}
                  onClick={() => updateWidget(widgetId, { type })}
                >
                  <Icon size={15} />
                </button>
              )
            })}
          </div>
        </div>
      </header>
      <div className="chart-body">{children(setting, definition)}</div>
    </article>
  )
}
