import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Check,
  Database,
  Download,
  FileDown,
  FileJson,
  FileSpreadsheet,
  Globe2,
  HardDrive,
  Info,
  KeyRound,
  LogOut,
  Mail,
  Moon,
  Palette,
  PiggyBank,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCurrencies } from '../context/CurrencyContext'
import { useFinance } from '../context/FinanceContext'
import { useToast } from '../components/ui/Toast'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Field, MoneyInput, TextInput } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badges'
import {
  exportBackupJson,
  exportInvestmentsCsv,
  exportSavingsCsv,
  exportTransactionsCsv,
  importTransactionsCsv,
  parseImportedJson,
} from '../lib/backup'
import { formatDate } from '../lib/dates'
import { formatCurrency, formatInteger, initials } from '../lib/format'
import type { FinanceData, Theme, Transaction } from '../types'

interface SettingsPageProps {
  theme: Theme
  onSetTheme: (theme: Theme) => void
}

type PendingImport =
  | { kind: 'json'; data: FinanceData; filename: string }
  | { kind: 'csv'; transactions: Transaction[]; filename: string }

export function SettingsPage({ theme, onSetTheme }: SettingsPageProps) {
  const { data, dispatch, portfolio, savingsTotal } = useFinance()
  const { user, updateProfile, changePassword, signOut } = useAuth()
  const { quotes, lastUpdated, refreshing, refresh } = useCurrencies()
  const { notify } = useToast()
  const [name, setName] = useState(data.settings.userName)
  const [email, setEmail] = useState(user?.email ?? '')
  const [initialCash, setInitialCash] = useState(data.settings.initialCash)
  const [usdRate, setUsdRate] = useState(data.settings.usdRate)
  const [currentPassword, setCurrentPassword] = useState('')
  const [nextPassword, setNextPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const jsonInputRef = useRef<HTMLInputElement>(null)
  const csvInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setName(data.settings.userName)
    setInitialCash(data.settings.initialCash)
    setUsdRate(data.settings.usdRate)
  }, [data.settings])

  useEffect(() => {
    setEmail(user?.email ?? '')
  }, [user?.email])

  const liveUsd = quotes.USD?.bid
  const liveUpdated = lastUpdated
    ? formatDate(lastUpdated, "dd MMM 'às' HH:mm")
    : 'aguardando conexão'

  const handleSavePreferences = async () => {
    if (!name.trim()) {
      notify('Informe um nome para o perfil.', 'error')
      return
    }
    if (usdRate <= 0) {
      notify('A cotação do dólar precisa ser maior que zero.', 'error')
      return
    }
    if (user && !user.isDemo) {
      try {
        await updateProfile({ name: name.trim(), email })
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Não foi possível atualizar a conta.', 'error')
        return
      }
    }
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: {
        userName: name.trim(),
        initialCash,
        usdRate,
      },
    })
    notify('Preferências salvas com sucesso.')
  }

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault()
    if (nextPassword !== confirmPassword) {
      notify('A confirmação da nova senha não confere.', 'error')
      return
    }
    try {
      await changePassword(currentPassword, nextPassword)
      setCurrentPassword('')
      setNextPassword('')
      setConfirmPassword('')
      notify('Senha atualizada com sucesso.')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível alterar a senha.', 'error')
    }
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>, kind: 'json' | 'csv') => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      if (kind === 'json') {
        const parsed = parseImportedJson(text)
        setPendingImport({ kind: 'json', data: parsed, filename: file.name })
      } else {
        const transactions = importTransactionsCsv(text)
        if (!transactions.length) throw new Error('Nenhum lançamento válido encontrado.')
        setPendingImport({ kind: 'csv', transactions, filename: file.name })
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível importar o arquivo.', 'error')
    }
  }

  const confirmImport = () => {
    if (!pendingImport) return
    if (pendingImport.kind === 'json') {
      dispatch({ type: 'IMPORT_DATA', payload: pendingImport.data })
      notify(`Backup "${pendingImport.filename}" importado com sucesso.`)
    } else {
      dispatch({ type: 'ADD_TRANSACTIONS', payload: pendingImport.transactions })
      notify(`${pendingImport.transactions.length} lançamentos importados do CSV.`)
    }
    setPendingImport(null)
  }

  const storageSize = new Blob([JSON.stringify(data)]).size
  const storageLabel =
    storageSize > 1024 * 1024
      ? `${(storageSize / (1024 * 1024)).toFixed(1)} MB`
      : `${(storageSize / 1024).toFixed(1)} KB`

  return (
    <div className="page settings-page">
      <PageHeader
        kicker="Preferências"
        title="Configurações"
        subtitle="Ajuste seu perfil, aparência e gerencie os dados salvos neste navegador."
        meta={
          <div className="page-meta-group">
            <span className="page-meta-chip">
              <ShieldCheck size={13} /> Dados locais e privados
            </span>
            <span className="page-meta-chip">
              <Database size={13} /> {formatInteger(data.transactions.length)} lançamentos ·{' '}
              {data.investments.length} ativos
            </span>
          </div>
        }
      />

      <div className="settings-grid">
        <section className="panel settings-panel settings-profile-panel">
          <header className="settings-section-head">
            <div className="settings-section-icon">
              <UserRound size={18} />
            </div>
            <div>
              <h2>Perfil & preferências</h2>
              <p>Esses dados personalizam seus indicadores e a conversão cambial.</p>
            </div>
          </header>

          <div className="profile-card">
            <span className="avatar avatar-lg">{initials(name || data.settings.userName)}</span>
            <div className="profile-card-copy">
              <strong>{name || data.settings.userName}</strong>
              <span>{user?.isDemo ? 'Sessão de demonstração' : user?.email || 'Perfil patrimonial'}</span>
            </div>
            <Badge tone={user?.isDemo ? 'warning' : 'positive'} dot>
              {user?.isDemo ? 'Demo' : 'Conta local'}
            </Badge>
          </div>

          <div className="form-grid settings-form">
            <Field label="Nome do titular" htmlFor="settings-name" className="span-2">
              <TextInput
                id="settings-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Seu nome"
              />
            </Field>
            <Field
              label="E-mail da conta"
              htmlFor="settings-email"
              className="span-2"
              hint={
                user?.isDemo
                  ? 'A conta de demonstração não possui e-mail editável.'
                  : 'Usado para entrar neste navegador. Nenhum e-mail é enviado.'
              }
            >
              <TextInput
                id="settings-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@email.com"
                disabled={user?.isDemo}
              />
            </Field>
            <Field
              label="Caixa inicial"
              htmlFor="settings-initial-cash"
              hint="Ponto de partida para o saldo disponível."
            >
              <MoneyInput
                id="settings-initial-cash"
                value={initialCash}
                onChange={setInitialCash}
              />
            </Field>
            <Field
              label="Cotação do dólar"
              htmlFor="settings-usd-rate"
              hint="Usada na conversão dos ativos em cripto."
            >
              <div className="settings-rate-row">
                <MoneyInput id="settings-usd-rate" value={usdRate} onChange={setUsdRate} />
                <Button
                  variant="soft"
                  size="sm"
                  icon={<Globe2 size={13} />}
                  disabled={!liveUsd || refreshing}
                  onClick={() => {
                    if (!liveUsd) return
                    setUsdRate(Number(liveUsd.toFixed(4)))
                    notify('Cotação ao vivo aplicada ao campo. Salve para confirmar.', 'info')
                  }}
                >
                  Ao vivo
                </Button>
              </div>
              <span className="settings-rate-live">
                <span className="live-dot" />
                {liveUsd
                  ? `Mercado: ${formatCurrency(liveUsd)} · ${liveUpdated}`
                  : 'Conectando ao mercado de câmbio…'}
              </span>
            </Field>
          </div>

          <div className="settings-actions">
            <span className="settings-inline-note">
              <Info size={13} /> Alterações valem imediatamente após salvar.
            </span>
            <Button variant="primary" onClick={handleSavePreferences}>
              Salvar preferências
            </Button>
          </div>
        </section>

        <section className="panel settings-panel">
          <header className="settings-section-head">
            <div className="settings-section-icon">
              <Palette size={18} />
            </div>
            <div>
              <h2>Aparência</h2>
              <p>Escolha a atmosfera visual do seu terminal financeiro.</p>
            </div>
          </header>

          <div className="theme-picker">
            <button
              type="button"
              className={`theme-option theme-option-dark ${theme === 'dark' ? 'theme-option-active' : ''}`.trim()}
              onClick={() => onSetTheme('dark')}
              aria-pressed={theme === 'dark'}
            >
              <span className="theme-preview">
                <span className="theme-preview-sidebar" />
                <span className="theme-preview-content">
                  <span className="theme-preview-line theme-preview-line-gold" />
                  <span className="theme-preview-line" />
                  <span className="theme-preview-line theme-preview-line-short" />
                </span>
              </span>
              <span className="theme-option-label">
                <span className="theme-option-icon">
                  <Moon size={15} />
                </span>
                <span>
                  <strong>Wealth Dark</strong>
                  <small>Grafite profundo & dourado</small>
                </span>
                {theme === 'dark' ? (
                  <span className="theme-check">
                    <Check size={13} />
                  </span>
                ) : null}
              </span>
            </button>

            <button
              type="button"
              className={`theme-option theme-option-light ${theme === 'light' ? 'theme-option-active' : ''}`.trim()}
              onClick={() => onSetTheme('light')}
              aria-pressed={theme === 'light'}
            >
              <span className="theme-preview">
                <span className="theme-preview-sidebar" />
                <span className="theme-preview-content">
                  <span className="theme-preview-line theme-preview-line-gold" />
                  <span className="theme-preview-line" />
                  <span className="theme-preview-line theme-preview-line-short" />
                </span>
              </span>
              <span className="theme-option-label">
                <span className="theme-option-icon">
                  <Sun size={15} />
                </span>
                <span>
                  <strong>Ledger Light</strong>
                  <small>Papel quente & tinta</small>
                </span>
                {theme === 'light' ? (
                  <span className="theme-check">
                    <Check size={13} />
                  </span>
                ) : null}
              </span>
            </button>
          </div>

          <div className="storage-card">
            <div className="storage-card-head">
              <span className="storage-icon">
                <HardDrive size={17} />
              </span>
              <div>
                <strong>Armazenamento local</strong>
                <span>{storageLabel} de dados neste navegador</span>
              </div>
              <Badge tone="info">LocalStorage</Badge>
            </div>
            <p>
              Nenhum dado financeiro é enviado para servidores. Faça backups periódicos para não
              perder suas informações ao limpar o navegador.
            </p>
          </div>
        </section>

        <section className="panel settings-panel settings-account-panel">
          <header className="settings-section-head">
            <div className="settings-section-icon">
              <Mail size={18} />
            </div>
            <div>
              <h2>Conta & segurança</h2>
              <p>Gerencie o acesso deste navegador e a proteção da sua senha.</p>
            </div>
          </header>

          {user?.isDemo ? (
            <div className="form-callout form-callout-muted account-demo-callout">
              <span className="form-callout-icon">
                <Info size={17} />
              </span>
              <div>
                <strong>Você está na demonstração</strong>
                <span>
                  Crie uma conta própria para manter um patrimônio independente e uma senha
                  exclusiva. Ao sair, a demonstração continua disponível para novas visitas.
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="account-facts">
                <div>
                  <span>E-mail de acesso</span>
                  <strong>{user?.email}</strong>
                </div>
                <div>
                  <span>Conta criada em</span>
                  <strong>{user ? formatDate(user.createdAt, 'dd MMM yyyy') : '—'}</strong>
                </div>
                <div>
                  <span>Armazenamento</span>
                  <strong>Local · PBKDF2</strong>
                </div>
              </div>

              <form className="account-password-form" onSubmit={handleChangePassword}>
                <Field label="Senha atual" htmlFor="settings-current-password">
                  <TextInput
                    id="settings-current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </Field>
                <div className="account-password-grid">
                  <Field label="Nova senha" htmlFor="settings-next-password">
                    <TextInput
                      id="settings-next-password"
                      type="password"
                      value={nextPassword}
                      onChange={(event) => setNextPassword(event.target.value)}
                      placeholder="Mínimo de 6 caracteres"
                      autoComplete="new-password"
                    />
                  </Field>
                  <Field label="Confirmar nova senha" htmlFor="settings-confirm-password">
                    <TextInput
                      id="settings-confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Repita a nova senha"
                      autoComplete="new-password"
                    />
                  </Field>
                </div>
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  icon={<KeyRound size={14} />}
                  disabled={!currentPassword || !nextPassword}
                >
                  Atualizar senha
                </Button>
              </form>
            </>
          )}

          <div className="settings-actions">
            <span className="settings-inline-note">
              <ShieldCheck size={13} /> Senhas protegidas com PBKDF2-SHA256 no seu dispositivo.
            </span>
            <Button variant="ghost" size="sm" icon={<LogOut size={14} />} onClick={signOut}>
              Sair da conta
            </Button>
          </div>
        </section>

        <section className="panel settings-panel settings-data-panel">
          <header className="settings-section-head">
            <div className="settings-section-icon">
              <Database size={18} />
            </div>
            <div>
              <h2>Backup & dados</h2>
              <p>Exporte, importe e mantenha o controle da sua base local.</p>
            </div>
          </header>

          <div className="backup-grid">
            <article className="backup-card">
              <span className="backup-icon backup-icon-gold">
                <FileJson size={19} />
              </span>
              <div className="backup-card-copy">
                <strong>Backup completo</strong>
                <span>JSON com lançamentos, orçamentos, carteira, proventos e configurações.</span>
              </div>
              <div className="backup-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download size={14} />}
                  onClick={() => {
                    exportBackupJson(data)
                    notify('Backup JSON exportado.')
                  }}
                >
                  Exportar JSON
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Upload size={14} />}
                  onClick={() => jsonInputRef.current?.click()}
                >
                  Importar
                </Button>
              </div>
            </article>

            <article className="backup-card">
              <span className="backup-icon backup-icon-emerald">
                <FileSpreadsheet size={19} />
              </span>
              <div className="backup-card-copy">
                <strong>Lançamentos em CSV</strong>
                <span>Compatível com Excel e Google Sheets. Importe de volta quando quiser.</span>
              </div>
              <div className="backup-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileDown size={14} />}
                  onClick={() => {
                    exportTransactionsCsv(data)
                    notify('Lançamentos exportados em CSV.')
                  }}
                >
                  Exportar CSV
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Upload size={14} />}
                  onClick={() => csvInputRef.current?.click()}
                >
                  Importar
                </Button>
              </div>
            </article>

            <article className="backup-card">
              <span className="backup-icon backup-icon-blue">
                <Wallet size={19} />
              </span>
              <div className="backup-card-copy">
                <strong>Carteira de investimentos</strong>
                <span>Posições, valores, proventos e rentabilidade em formato de planilha.</span>
              </div>
              <div className="backup-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileDown size={14} />}
                  onClick={() => {
                    exportInvestmentsCsv(data)
                    notify('Carteira exportada em CSV.')
                  }}
                >
                  Exportar CSV
                </Button>
              </div>
            </article>

            <article className="backup-card">
              <span className="backup-icon backup-icon-gold">
                <PiggyBank size={19} />
              </span>
              <div className="backup-card-copy">
                <strong>Metas de poupança</strong>
                <span>Progresso, aportes e resgates de cada objetivo em formato de planilha.</span>
              </div>
              <div className="backup-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileDown size={14} />}
                  onClick={() => {
                    exportSavingsCsv(data)
                    notify('Metas de poupança exportadas em CSV.')
                  }}
                >
                  Exportar CSV
                </Button>
              </div>
            </article>
          </div>

          <div className="backup-summary">
            <div>
              <span>Patrimônio investido</span>
              <strong>{formatCurrency(portfolio.current)}</strong>
            </div>
            <div>
              <span>Lançamentos</span>
              <strong>{formatInteger(data.transactions.length)}</strong>
            </div>
            <div>
              <span>Ativos</span>
              <strong>{data.investments.length}</strong>
            </div>
            <div>
              <span>Proventos registrados</span>
              <strong>{formatInteger(data.movements.filter((movement) => movement.type === 'provento').length)}</strong>
            </div>
            <div>
              <span>Guardado em metas</span>
              <strong>{formatCurrency(savingsTotal)}</strong>
            </div>
          </div>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => handleFile(event, 'json')}
          />
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(event) => handleFile(event, 'csv')}
          />
        </section>

        <section className="panel settings-panel settings-control-panel danger-zone-panel">
          <header className="settings-section-head">
            <div className="settings-section-icon settings-section-icon-danger">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h2>Controle da base local</h2>
              <p>Restaure o cenário de demonstração ou comece do zero.</p>
            </div>
          </header>

          <div className="data-action-list">
            <div className="data-action-row">
              <span className="data-action-icon">
                <RotateCcw size={17} />
              </span>
              <div>
                <strong>Restaurar dados de exemplo</strong>
                <span>Recria lançamentos, orçamentos, carteira e metas de poupança demonstrativas.</span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setConfirmRestore(true)}>
                Restaurar
              </Button>
            </div>
            <div className="data-action-row data-action-danger">
              <span className="data-action-icon">
                <Trash2 size={17} />
              </span>
              <div>
                <strong>Limpar todos os dados</strong>
                <span>Remove lançamentos, ativos, proventos, metas e zera o caixa inicial.</span>
              </div>
              <Button variant="danger" size="sm" onClick={() => setConfirmClear(true)}>
                Limpar dados
              </Button>
            </div>
          </div>

          <div className="settings-version">
            <span>Aurum · Gestão Financeira & Patrimônio</span>
            <span>Versão 1.0 · 2026</span>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title={pendingImport?.kind === 'json' ? 'Importar backup completo?' : 'Importar lançamentos CSV?'}
        description={
          pendingImport?.kind === 'json'
            ? `O backup "${pendingImport.filename}" substituirá todos os dados atuais. Esta ação não pode ser desfeita.`
            : pendingImport?.kind === 'csv'
              ? `${pendingImport.transactions.length} lançamentos de "${pendingImport.filename}" serão adicionados ao extrato atual.`
              : ''
        }
        confirmLabel={pendingImport?.kind === 'json' ? 'Substituir e importar' : 'Adicionar lançamentos'}
        tone={pendingImport?.kind === 'json' ? 'danger' : 'primary'}
        onClose={() => setPendingImport(null)}
        onConfirm={confirmImport}
      />
      <ConfirmDialog
        open={confirmRestore}
        title="Restaurar dados de exemplo?"
        description="Todos os dados atuais serão substituídos pelo cenário demonstrativo completo da Aurum."
        confirmLabel="Restaurar exemplo"
        tone="danger"
        onClose={() => setConfirmRestore(false)}
        onConfirm={() => {
          dispatch({ type: 'RESTORE_SAMPLE' })
          notify('Dados de exemplo restaurados.')
        }}
      />
      <ConfirmDialog
        open={confirmClear}
        title="Limpar todos os dados?"
        description="Lançamentos, orçamentos, investimentos, proventos, metas de poupança e histórico serão removidos. Seu tema, conta e nome de perfil serão mantidos."
        confirmLabel="Limpar tudo"
        tone="danger"
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          dispatch({ type: 'CLEAR_DATA' })
          notify('Todos os dados financeiros foram removidos.', 'info')
        }}
      />
    </div>
  )
}
