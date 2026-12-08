import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, Coins, Info } from 'lucide-react'
import { INVESTMENT_CLASSES, getInvestmentClass } from '../../config'
import { useFinance } from '../../context/FinanceContext'
import { useToast } from '../ui/Toast'
import { getInvestmentMetrics } from '../../lib/finance'
import { formatCurrency, formatPercent } from '../../lib/format'
import type { MovementType } from '../../types'
import { Button } from '../ui/Button'
import { Field, MoneyInput, Select, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { SegmentedControl } from '../ui/SegmentedControl'

interface MovementModalProps {
  open: boolean
  initialInvestmentId?: string
  initialType?: MovementType
  onClose: () => void
}

const todayISO = () => new Date().toISOString().slice(0, 10)

export function MovementModal({
  open,
  initialInvestmentId,
  initialType = 'aporte',
  onClose,
}: MovementModalProps) {
  const { data, dispatch, investmentMetrics } = useFinance()
  const { notify } = useToast()
  const [investmentId, setInvestmentId] = useState('')
  const [type, setType] = useState<MovementType>(initialType)
  const [amount, setAmount] = useState(0)
  const [date, setDate] = useState(todayISO())
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setInvestmentId(initialInvestmentId ?? data.investments[0]?.id ?? '')
    setType(initialType)
    setAmount(0)
    setDate(todayISO())
    setNotes('')
    setErrors({})
  }, [open, initialInvestmentId, initialType, data.investments])

  const selectedInvestment = data.investments.find((investment) => investment.id === investmentId)
  const selectedClass = selectedInvestment ? getInvestmentClass(selectedInvestment.class) : null
  const metrics = selectedInvestment ? getInvestmentMetrics(selectedInvestment, data.settings.usdRate) : null

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!selectedInvestment) nextErrors.investmentId = 'Selecione um ativo.'
    if (!amount || amount <= 0) nextErrors.amount = 'Informe um valor maior que zero.'
    if (!date) nextErrors.date = 'Informe a data.'
    if (
      selectedInvestment &&
      metrics &&
      type === 'resgate' &&
      amount > metrics.current
    ) {
      nextErrors.amount = 'O resgate não pode ser maior que a posição atual.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || !selectedInvestment) return

    dispatch({
      type: 'ADD_MOVEMENT',
      payload: {
        investmentId: selectedInvestment.id,
        type,
        date,
        amount,
        notes: notes.trim() || undefined,
      },
    })
    notify(
      type === 'aporte'
        ? 'Aporte registrado com sucesso.'
        : type === 'resgate'
          ? 'Resgate registrado com sucesso.'
          : 'Provento registrado com sucesso.',
    )
    onClose()
  }

  const typeLabel = type === 'aporte' ? 'Aporte' : type === 'resgate' ? 'Resgate' : 'Provento'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar movimentação"
      description="Atualize sua posição com aportes, resgates ou proventos recebidos."
      eyebrow="Carteira"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="movement-form">
            Registrar {typeLabel.toLowerCase()}
          </Button>
        </>
      }
    >
      <form id="movement-form" onSubmit={handleSubmit} className="modal-form">
        <SegmentedControl
          ariaLabel="Tipo de movimentação"
          fullWidth
          value={type}
          onChange={setType}
          options={[
            { value: 'aporte', label: 'Aporte', icon: <ArrowDownToLine size={15} /> },
            { value: 'resgate', label: 'Resgate', icon: <ArrowUpFromLine size={15} /> },
            { value: 'provento', label: 'Provento', icon: <Coins size={15} /> },
          ]}
        />

        <div className="form-grid">
          <Field label="Ativo" htmlFor="movement-investment" required error={errors.investmentId} className="span-2">
            <Select
              id="movement-investment"
              value={investmentId}
              onChange={(event) => setInvestmentId(event.target.value)}
              data-autofocus
            >
              {INVESTMENT_CLASSES.map((investmentClass) => {
                const options = data.investments.filter(
                  (investment) => investment.class === investmentClass.key,
                )
                if (!options.length) return null
                return (
                  <optgroup label={investmentClass.label} key={investmentClass.key}>
                    {options.map((investment) => (
                      <option value={investment.id} key={investment.id}>
                        {investment.ticker} · {investment.name}
                      </option>
                    ))}
                  </optgroup>
                )
              })}
            </Select>
          </Field>

          <Field label="Valor da movimentação" htmlFor="movement-amount" required error={errors.amount}>
            <MoneyInput
              id="movement-amount"
              value={amount}
              onChange={(value) => {
                setAmount(value)
                setErrors((current) => ({ ...current, amount: '' }))
              }}
              invalid={Boolean(errors.amount)}
            />
          </Field>

          <Field label="Data" htmlFor="movement-date" required error={errors.date}>
            <input
              id="movement-date"
              className="input"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>

          <Field label="Observações" htmlFor="movement-notes" className="span-2">
            <Textarea
              id="movement-notes"
              rows={2}
              placeholder="Opcional"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>
        </div>

        {selectedInvestment && metrics && selectedClass ? (
          <div className="movement-summary">
            <div className="movement-summary-head">
              <span
                className="movement-summary-dot"
                style={{ backgroundColor: selectedClass.color }}
              />
              <strong>{selectedInvestment.ticker}</strong>
              <span>{selectedInvestment.name}</span>
              <span
                className="class-badge movement-class-badge"
                style={{
                  color: selectedClass.color,
                  backgroundColor: `color-mix(in srgb, ${selectedClass.color} 12%, transparent)`,
                }}
              >
                {selectedClass.label}
              </span>
            </div>
            <div className="movement-summary-grid">
              <div>
                <span>Aportado</span>
                <strong>{formatCurrency(metrics.invested)}</strong>
              </div>
              <div>
                <span>Valor atual</span>
                <strong>{formatCurrency(metrics.current)}</strong>
              </div>
              <div>
                <span>Resultado</span>
                <strong className={metrics.profit >= 0 ? 'positive' : 'negative'}>
                  {formatCurrency(metrics.profit)} · {formatPercent(metrics.profitPct, 1, true)}
                </strong>
              </div>
              {selectedInvestment.class === 'cripto' ? (
                <div>
                  <span>Posição em USD</span>
                  <strong>{formatCurrency(metrics.currentUsd, 'USD')}</strong>
                </div>
              ) : null}
            </div>
            <p className="movement-summary-note">
              <Info size={13} />
              {type === 'aporte'
                ? selectedInvestment.class === 'cripto'
                  ? 'O valor em reais será convertido para USD pela cotação do dólar configurada.'
                  : 'O aporte será incorporado à posição usando a cotação atual do ativo.'
                : type === 'resgate'
                  ? 'O resgate reduz a posição atual e o valor aportado proporcionalmente.'
                  : 'Proventos são registrados como rendimento recebido, sem alterar o valor da posição.'}
            </p>
          </div>
        ) : (
          <div className="form-callout form-callout-muted">
            <span className="form-callout-icon">
              <Info size={17} />
            </span>
            <div>
              <strong>Nenhum ativo selecionado</strong>
              <span>Cadastre um investimento para começar a registrar movimentações.</span>
            </div>
          </div>
        )}
      </form>
    </Modal>
  )
}
