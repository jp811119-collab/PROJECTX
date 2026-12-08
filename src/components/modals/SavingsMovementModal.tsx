import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, PiggyBank } from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import { today, toISODate } from '../../lib/dates'
import { uid } from '../../lib/finance'
import { formatCurrency } from '../../lib/format'
import { getSavingsGoalMetrics } from '../../lib/savings'
import type { SavingsMovementType } from '../../types'
import { Button } from '../ui/Button'
import { Field, MoneyInput, Select, Textarea, TextInput } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { SegmentedControl } from '../ui/SegmentedControl'
import { useToast } from '../ui/Toast'

interface SavingsMovementModalProps {
  open: boolean
  goalId?: string
  initialType?: SavingsMovementType
  onClose: () => void
}

export function SavingsMovementModal({
  open,
  goalId,
  initialType = 'aporte',
  onClose,
}: SavingsMovementModalProps) {
  const { data, dispatch } = useFinance()
  const { notify } = useToast()
  const [selectedGoalId, setSelectedGoalId] = useState(goalId ?? data.savingsGoals[0]?.id ?? '')
  const [type, setType] = useState<SavingsMovementType>(initialType)
  const [amount, setAmount] = useState(0)
  const [date, setDate] = useState(toISODate(today()))
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    setSelectedGoalId(goalId ?? data.savingsGoals[0]?.id ?? '')
    setType(initialType)
    setAmount(0)
    setDate(toISODate(today()))
    setNotes('')
  }, [open, goalId, initialType, data.savingsGoals])

  const selectedGoal = data.savingsGoals.find((goal) => goal.id === selectedGoalId)
  const metrics = useMemo(
    () =>
      selectedGoal
        ? getSavingsGoalMetrics(selectedGoal, data.savingsMovements)
        : null,
    [selectedGoal, data.savingsMovements],
  )

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!selectedGoal) {
      notify('Selecione uma meta de poupança.', 'error')
      return
    }
    if (amount <= 0) {
      notify('Informe um valor maior que zero.', 'error')
      return
    }
    if (!date) {
      notify('Informe a data do movimento.', 'error')
      return
    }
    if (type === 'resgate' && metrics && amount > metrics.saved) {
      notify(`O resgate máximo disponível nesta meta é ${formatCurrency(metrics.saved)}.`, 'error')
      return
    }
    dispatch({
      type: 'ADD_SAVINGS_MOVEMENT',
      payload: {
        id: uid('sav'),
        goalId: selectedGoal.id,
        type,
        amount,
        date,
        notes: notes.trim() || undefined,
      },
    })
    notify(
      type === 'aporte'
        ? `${formatCurrency(amount)} aportados em ${selectedGoal.name}.`
        : `${formatCurrency(amount)} resgatados de ${selectedGoal.name}.`,
    )
    onClose()
  }

  const title = type === 'aporte' ? 'Novo aporte' : 'Registrar resgate'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description="O movimento ajusta o saldo da meta e entra no histórico da poupança."
      eyebrow="Poupança"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="savings-movement-form"
            disabled={!data.savingsGoals.length}
          >
            {type === 'aporte' ? 'Confirmar aporte' : 'Confirmar resgate'}
          </Button>
        </>
      }
    >
      {data.savingsGoals.length === 0 ? (
        <div className="form-callout form-callout-muted">
          <span className="form-callout-icon">
            <PiggyBank size={17} />
          </span>
          <div>
            <strong>Nenhuma meta criada</strong>
            <span>Crie uma meta de poupança antes de registrar movimentos.</span>
          </div>
        </div>
      ) : (
        <form id="savings-movement-form" className="modal-form" onSubmit={handleSubmit}>
          <SegmentedControl
            options={[
              { value: 'aporte', label: 'Aporte', icon: <ArrowDownToLine size={14} /> },
              { value: 'resgate', label: 'Resgate', icon: <ArrowUpFromLine size={14} /> },
            ]}
            value={type}
            onChange={(next) => setType(next as SavingsMovementType)}
            ariaLabel="Tipo de movimento"
            fullWidth
          />

          <Field label="Meta" htmlFor="savings-movement-goal" required>
            <Select
              id="savings-movement-goal"
              value={selectedGoalId}
              onChange={(event) => setSelectedGoalId(event.target.value)}
              data-autofocus
            >
              {data.savingsGoals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="form-grid">
            <Field label="Valor" htmlFor="savings-movement-amount" required>
              <MoneyInput id="savings-movement-amount" value={amount} onChange={setAmount} />
            </Field>
            <Field label="Data" htmlFor="savings-movement-date" required>
              <TextInput
                id="savings-movement-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
          </div>

          {metrics ? (
            <div className="savings-movement-summary">
              <div>
                <span>Saldo atual</span>
                <strong>{formatCurrency(metrics.saved)}</strong>
              </div>
              <div>
                <span>Após o movimento</span>
                <strong
                  className={
                    type === 'resgate' && amount > metrics.saved ? 'negative' : 'positive'
                  }
                >
                  {formatCurrency(
                    type === 'aporte'
                      ? metrics.saved + amount
                      : Math.max(0, metrics.saved - amount),
                  )}
                </strong>
              </div>
            </div>
          ) : null}

          <Field label="Observações" htmlFor="savings-movement-notes">
            <Textarea
              id="savings-movement-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Opcional"
            />
          </Field>
        </form>
      )}
    </Modal>
  )
}
