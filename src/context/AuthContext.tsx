import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AUTH_SESSION_KEY, AUTH_USERS_KEY } from '../config'
import {
  createSalt,
  hashPassword,
  isEmailValid,
  normalizeEmail,
  verifyPassword,
} from '../lib/auth'
import { uid } from '../lib/finance'

export type StarterMode = 'sample' | 'empty'

export interface AuthUser {
  id: string
  name: string
  email: string
  createdAt: string
  starter: StarterMode
  isDemo?: boolean
}

interface StoredAccount {
  id: string
  name: string
  email: string
  passwordHash: string
  passwordSalt: string
  createdAt: string
  starter: StarterMode
}

interface AuthState {
  accounts: StoredAccount[]
  user: AuthUser | null
}

interface SignUpInput {
  name: string
  email: string
  password: string
  starter: StarterMode
}

interface AuthContextValue {
  user: AuthUser | null
  accountsCount: number
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: SignUpInput) => Promise<void>
  enterDemo: () => void
  signOut: () => void
  updateProfile: (patch: { name?: string; email?: string }) => Promise<void>
  changePassword: (currentPassword: string, nextPassword: string) => Promise<void>
}

const DEMO_USER: AuthUser = {
  id: 'demo',
  name: 'Rafael Monteiro',
  email: 'demo@aurum.app',
  createdAt: new Date().toISOString(),
  starter: 'sample',
  isDemo: true,
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toPublicUser(account: StoredAccount): AuthUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    createdAt: account.createdAt,
    starter: account.starter,
    isDemo: false,
  }
}

function readAccounts(): StoredAccount[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(AUTH_USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is StoredAccount =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as StoredAccount).id === 'string' &&
        typeof (item as StoredAccount).email === 'string' &&
        typeof (item as StoredAccount).passwordHash === 'string' &&
        typeof (item as StoredAccount).passwordSalt === 'string',
    )
  } catch {
    return []
  }
}

function readSessionUser(accounts: StoredAccount[]): AuthUser | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_KEY)
    if (!raw) return null
    if (raw === 'demo') return DEMO_USER
    const parsed = JSON.parse(raw) as { userId?: string } | null
    const userId = parsed?.userId
    if (!userId) return null
    const account = accounts.find((item) => item.id === userId)
    return account ? toPublicUser(account) : null
  } catch {
    return null
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  try {
    window.localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(accounts))
  } catch {
    // The session still works in memory if storage is unavailable.
  }
}

function writeSession(user: AuthUser | null): void {
  try {
    if (!user) {
      window.localStorage.removeItem(AUTH_SESSION_KEY)
      return
    }
    window.localStorage.setItem(
      AUTH_SESSION_KEY,
      user.isDemo ? 'demo' : JSON.stringify({ userId: user.id }),
    )
  } catch {
    // Session persistence is optional.
  }
}

function initialState(): AuthState {
  const accounts = readAccounts()
  return { accounts, user: readSessionUser(accounts) }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState)

  const signIn = useCallback(async (email: string, password: string) => {
    const normalized = normalizeEmail(email)
    if (!normalized) throw new Error('Informe o e-mail da sua conta.')
    if (!password) throw new Error('Informe sua senha.')
    const account = readAccounts().find((item) => item.email === normalized)
    if (!account) throw new Error('Não encontramos uma conta com este e-mail.')
    const valid = await verifyPassword(password, account.passwordHash, account.passwordSalt)
    if (!valid) throw new Error('Senha incorreta. Tente novamente.')
    const user = toPublicUser(account)
    writeSession(user)
    setState({ accounts: readAccounts(), user })
  }, [])

  const signUp = useCallback(async ({ name, email, password, starter }: SignUpInput) => {
    const cleanName = name.trim()
    const normalized = normalizeEmail(email)
    if (cleanName.length < 2) throw new Error('Informe seu nome completo.')
    if (!isEmailValid(normalized)) throw new Error('Informe um e-mail válido.')
    if (password.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.')
    const accounts = readAccounts()
    if (accounts.some((item) => item.email === normalized)) {
      throw new Error('Já existe uma conta com este e-mail neste navegador.')
    }
    const salt = createSalt()
    const { hash } = await hashPassword(password, salt)
    const account: StoredAccount = {
      id: uid('user'),
      name: cleanName,
      email: normalized,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
      starter,
    }
    const nextAccounts = [...accounts, account]
    writeAccounts(nextAccounts)
    const user = toPublicUser(account)
    writeSession(user)
    setState({ accounts: nextAccounts, user })
  }, [])

  const enterDemo = useCallback(() => {
    writeSession(DEMO_USER)
    setState((current) => ({ ...current, user: DEMO_USER }))
  }, [])

  const signOut = useCallback(() => {
    writeSession(null)
    setState((current) => ({ ...current, user: null }))
  }, [])

  const updateProfile = useCallback(
    async (patch: { name?: string; email?: string }) => {
      if (!state.user) throw new Error('Nenhuma sessão ativa.')
      if (state.user.isDemo) throw new Error('A conta de demonstração não pode ser alterada.')
      const accounts = readAccounts()
      const current = accounts.find((item) => item.id === state.user?.id)
      if (!current) throw new Error('Conta não encontrada.')

      const nextName = patch.name !== undefined ? patch.name.trim() : current.name
      const nextEmail = patch.email !== undefined ? normalizeEmail(patch.email) : current.email
      if (nextName.length < 2) throw new Error('Informe um nome válido.')
      if (!isEmailValid(nextEmail)) throw new Error('Informe um e-mail válido.')
      if (accounts.some((item) => item.id !== current.id && item.email === nextEmail)) {
        throw new Error('Este e-mail já está em uso por outra conta.')
      }

      const updated: StoredAccount = { ...current, name: nextName, email: nextEmail }
      const nextAccounts = accounts.map((item) => (item.id === current.id ? updated : item))
      writeAccounts(nextAccounts)
      const user = toPublicUser(updated)
      writeSession(user)
      setState({ accounts: nextAccounts, user })
    },
    [state.user],
  )

  const changePassword = useCallback(
    async (currentPassword: string, nextPassword: string) => {
      if (!state.user) throw new Error('Nenhuma sessão ativa.')
      if (state.user.isDemo) throw new Error('A conta de demonstração não possui senha.')
      const accounts = readAccounts()
      const current = accounts.find((item) => item.id === state.user?.id)
      if (!current) throw new Error('Conta não encontrada.')
      const valid = await verifyPassword(
        currentPassword,
        current.passwordHash,
        current.passwordSalt,
      )
      if (!valid) throw new Error('A senha atual está incorreta.')
      if (nextPassword.length < 6) throw new Error('A nova senha precisa ter pelo menos 6 caracteres.')
      const salt = createSalt()
      const { hash } = await hashPassword(nextPassword, salt)
      const updated: StoredAccount = {
        ...current,
        passwordHash: hash,
        passwordSalt: salt,
      }
      const nextAccounts = accounts.map((item) => (item.id === current.id ? updated : item))
      writeAccounts(nextAccounts)
      setState({ accounts: nextAccounts, user: toPublicUser(updated) })
    },
    [state.user],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user: state.user,
      accountsCount: state.accounts.length,
      signIn,
      signUp,
      enterDemo,
      signOut,
      updateProfile,
      changePassword,
    }),
    [state.accounts.length, state.user, signIn, signUp, enterDemo, signOut, updateProfile, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return context
}
