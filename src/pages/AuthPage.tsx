import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Globe2,
  LockKeyhole,
  Mail,
  Moon,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  UserRound,
  Wallet,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Field, TextInput } from '../components/ui/Field'
import { Logo } from '../components/ui/Logo'
import { useAuth } from '../context/AuthContext'
import { passwordStrength } from '../lib/auth'
import type { Theme } from '../types'

interface AuthPageProps {
  theme: Theme
  onToggleTheme: () => void
}

type AuthMode = 'login' | 'register'

const FEATURES = [
  { icon: Wallet, title: 'Patrimônio em um só lugar', text: 'Caixa, investimentos, proventos e poupança.' },
  { icon: Globe2, title: 'Câmbio em tempo real', text: 'Dólar, euro e principais moedas do mundo.' },
  { icon: PiggyBank, title: 'Metas que saem do papel', text: 'Aportes, resgates e projeções mensais.' },
  { icon: ShieldCheck, title: 'Privado por padrão', text: 'Seus dados ficam apenas neste navegador.' },
]

export function AuthPage({ theme, onToggleTheme }: AuthPageProps) {
  const { signIn, signUp, enterDemo, accountsCount } = useAuth()
  const [mode, setMode] = useState<AuthMode>(accountsCount > 0 ? 'login' : 'register')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [starter, setStarter] = useState<'sample' | 'empty'>('sample')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const strength = passwordStrength(password)

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setError(null)
    setPassword('')
    setConfirm('')
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (mode === 'register' && password !== confirm) {
      setError('As senhas não conferem.')
      return
    }
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signIn(email, password)
      } else {
        await signUp({ name, email, password, starter })
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Não foi possível concluir o acesso.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-showcase">
        <div className="auth-showcase-top">
          <Logo />
          <span className="auth-showcase-badge">
            <Sparkles size={13} /> Private wealth OS
          </span>
        </div>

        <div className="auth-showcase-body">
          <span className="auth-kicker">Sua central patrimonial</span>
          <h1>
            Clareza para o seu dinheiro,
            <span> do presente ao legado.</span>
          </h1>
          <p>
            A Aurum organiza seu fluxo de caixa, sua carteira, suas metas de poupança e o câmbio
            global em um único painel privado.
          </p>

          <ul className="auth-feature-list">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              return (
                <li key={feature.title}>
                  <span className="auth-feature-icon">
                    <Icon size={17} />
                  </span>
                  <span>
                    <strong>{feature.title}</strong>
                    <small>{feature.text}</small>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="auth-showcase-foot">
          <div className="auth-stat">
            <strong>11</strong>
            <span>moedas monitoradas</span>
          </div>
          <div className="auth-stat">
            <strong>100%</strong>
            <span>dados locais</span>
          </div>
          <div className="auth-stat">
            <strong>PBKDF2</strong>
            <span>proteção de senha</span>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-main-top">
          <span className="auth-main-brand">
            <Logo compact /> Aurum
          </span>
          <button
            type="button"
            className="auth-theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Ledger Light' : 'Wealth Dark'}</span>
          </button>
        </div>

        <div className="auth-card">
          <header className="auth-card-head">
            <span className="auth-card-eyebrow">
              {accountsCount === 0 ? 'Primeiro acesso' : 'Bem-vindo de volta'}
            </span>
            <h2>{mode === 'login' ? 'Entrar na sua conta' : 'Criar sua conta'}</h2>
            <p>
              {mode === 'login'
                ? 'Acesse seu painel financeiro pessoal neste navegador.'
                : 'Cada conta mantém um patrimônio, metas e histórico independentes.'}
            </p>
          </header>

          <div className="auth-tabs" role="tablist" aria-label="Modo de acesso">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'auth-tab-active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'auth-tab-active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Criar conta
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' ? (
              <Field label="Nome completo" htmlFor="auth-name" required>
                <div className="auth-input">
                  <UserRound size={16} />
                  <TextInput
                    id="auth-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Como podemos te chamar?"
                    autoComplete="name"
                    autoFocus
                  />
                </div>
              </Field>
            ) : null}

            <Field label="E-mail" htmlFor="auth-email" required>
              <div className="auth-input">
                <Mail size={16} />
                <TextInput
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="voce@email.com"
                  autoComplete="email"
                  autoFocus={mode === 'login'}
                />
              </div>
            </Field>

            <Field
              label="Senha"
              htmlFor="auth-password"
              required
              hint={mode === 'register' ? 'Mínimo de 6 caracteres.' : undefined}
            >
              <div className="auth-input auth-input-password">
                <LockKeyhole size={16} />
                <TextInput
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            {mode === 'register' ? (
              <>
                {password ? (
                  <div className="auth-strength">
                    <span className={`auth-strength-label auth-strength-${strength.tone}`}>
                      Força: {strength.label}
                    </span>
                    <span className="auth-strength-track">
                      <span className={`auth-strength-fill auth-strength-${strength.tone}`} style={{ width: `${Math.max(12, strength.score * 20)}%` }} />
                    </span>
                  </div>
                ) : null}

                <Field label="Confirmar senha" htmlFor="auth-confirm" required>
                  <div className="auth-input">
                    <LockKeyhole size={16} />
                    <TextInput
                      id="auth-confirm"
                      type={showPassword ? 'text' : 'password'}
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      placeholder="Repita a senha"
                      autoComplete="new-password"
                    />
                  </div>
                </Field>

                <label className="auth-starter">
                  <input
                    type="checkbox"
                    checked={starter === 'sample'}
                    onChange={(event) => setStarter(event.target.checked ? 'sample' : 'empty')}
                  />
                  <span className="auth-starter-box">{starter === 'sample' ? <Check size={12} /> : null}</span>
                  <span>
                    <strong>Começar com dados de exemplo</strong>
                    <small>Você pode limpar tudo depois em Configurações.</small>
                  </span>
                </label>
              </>
            ) : null}

            {error ? (
              <div className="auth-error" role="alert">
                {error}
              </div>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
              iconRight={<ArrowRight size={16} />}
            >
              {submitting
                ? 'Processando…'
                : mode === 'login'
                  ? 'Entrar no painel'
                  : 'Criar conta e começar'}
            </Button>
          </form>

          <div className="auth-divider">
            <span>ou</span>
          </div>

          <button type="button" className="auth-demo" onClick={enterDemo}>
            <span className="auth-demo-icon">
              <Sparkles size={17} />
            </span>
            <span>
              <strong>Explorar demonstração</strong>
              <small>Abra o painel com uma carteira completa de exemplo.</small>
            </span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="auth-main-foot">
          <span>
            <ShieldCheck size={13} /> Sem servidor. Sem rastreamento. Somente este navegador.
          </span>
          <span className="auth-secure-note">
            <LockKeyhole size={12} /> Senhas protegidas com PBKDF2-SHA256
          </span>
        </div>
      </main>
    </div>
  )
}
