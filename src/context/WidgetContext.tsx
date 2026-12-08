import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { WIDGET_DEFINITIONS, WIDGET_STORAGE_KEY, getDefaultWidgetSettings } from '../config'
import type { PageKey, WidgetSetting, WidgetSettings } from '../types'

interface WidgetContextValue {
  settings: WidgetSettings
  updateWidget: (id: string, patch: Partial<WidgetSetting>) => void
  resetPage: (page: Exclude<PageKey, 'settings'>) => void
}

const WidgetContext = createContext<WidgetContextValue | null>(null)

function loadSettings(storageKey: string): WidgetSettings {
  const defaults = getDefaultWidgetSettings()
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<WidgetSettings>
    const merged: WidgetSettings = { ...defaults }
    Object.entries(parsed).forEach(([id, setting]) => {
      if (setting && defaults[id]) {
        merged[id] = {
          ...defaults[id],
          ...setting,
        }
      }
    })
    return merged
  } catch {
    return defaults
  }
}

interface WidgetProviderProps {
  children: ReactNode
  storageKey?: string
}

export function WidgetProvider({ children, storageKey = WIDGET_STORAGE_KEY }: WidgetProviderProps) {
  const [settings, setSettings] = useState<WidgetSettings>(() => loadSettings(storageKey))

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(settings))
    } catch {
      // Persistence is optional; the current session still works.
    }
  }, [settings, storageKey])

  const value = useMemo<WidgetContextValue>(
    () => ({
      settings,
      updateWidget: (id, patch) =>
        setSettings((current) => ({
          ...current,
          [id]: { ...current[id], ...patch },
        })),
      resetPage: (page) => {
        const defaults = getDefaultWidgetSettings()
        setSettings((current) => {
          const next = { ...current }
          WIDGET_DEFINITIONS.filter((widget) => widget.page === page).forEach((widget) => {
            next[widget.id] = defaults[widget.id]
          })
          return next
        })
      },
    }),
    [settings],
  )

  return <WidgetContext.Provider value={value}>{children}</WidgetContext.Provider>
}

export function useWidgets(): WidgetContextValue {
  const context = useContext(WidgetContext)
  if (!context) throw new Error('useWidgets deve ser usado dentro de WidgetProvider')
  return context
}
