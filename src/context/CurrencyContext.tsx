import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  fetchRates,
  readRatesCache,
  writeRatesCache,
  type CurrencyQuote,
  type RatesSnapshot,
  type RatesSource,
} from '../lib/currencies'

interface CurrencyContextValue {
  snapshot: RatesSnapshot | null
  quotes: Record<string, CurrencyQuote>
  rates: Record<string, number>
  loading: boolean
  refreshing: boolean
  error: string | null
  source: RatesSource | null
  lastUpdated: Date | null
  isStale: boolean
  refresh: () => Promise<void>
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)
const POLL_INTERVAL = 60_000

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const cached = useRef<RatesSnapshot | null>(readRatesCache())
  const [snapshot, setSnapshot] = useState<RatesSnapshot | null>(cached.current)
  const snapshotRef = useRef<RatesSnapshot | null>(cached.current)
  snapshotRef.current = snapshot
  const [loading, setLoading] = useState(!cached.current)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef<Promise<void> | null>(null)
  const lastFetch = useRef<number>(cached.current ? Date.parse(cached.current.fetchedAt) : 0)

  const refresh = useCallback(async () => {
    if (inFlight.current) return inFlight.current
    const task = (async () => {
      setRefreshing(true)
      try {
        const next = await fetchRates()
        if (next.source === 'offline' && snapshotRef.current) {
          setError('Não foi possível atualizar as cotações agora. Exibindo os últimos valores conhecidos.')
        } else {
          setSnapshot(next)
          setError(
            next.source === 'offline'
              ? 'Sem conexão com os provedores de câmbio. Exibindo valores de referência offline.'
              : null,
          )
          if (next.source !== 'offline') writeRatesCache(next)
        }
        lastFetch.current = Date.now()
      } catch {
        setError('Não foi possível atualizar as cotações agora.')
      } finally {
        setLoading(false)
        setRefreshing(false)
        inFlight.current = null
      }
    })()
    inFlight.current = task
    return task
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, POLL_INTERVAL)

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetch.current > POLL_INTERVAL) {
        void refresh()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
    // The polling effect intentionally runs once for the provider lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value = useMemo<CurrencyContextValue>(() => {
    const quotes = snapshot?.quotes ?? {}
    const rates = Object.fromEntries(
      Object.entries(quotes).map(([code, quote]) => [code, quote.bid]),
    ) as Record<string, number>
    return {
      snapshot,
      quotes,
      rates,
      loading,
      refreshing,
      error,
      source: snapshot?.source ?? null,
      lastUpdated: snapshot ? new Date(snapshot.fetchedAt) : null,
      isStale: Boolean(snapshot?.stale),
      refresh,
    }
  }, [snapshot, loading, refreshing, error, refresh])

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrencies(): CurrencyContextValue {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrencies deve ser usado dentro de CurrencyProvider')
  return context
}
