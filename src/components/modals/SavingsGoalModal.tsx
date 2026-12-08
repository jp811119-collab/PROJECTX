import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Check, Target } from 'lucide-react'
import { SAVINGS_COLORS } from '../../config'
import { useFinance } from '../../context/FinanceContext'
import { uid } from '../../lib/finance'
import { formatCurrency } from '../../lib/format'
import type { SavingsGoal } from '../../types'
import { SavingsIcon, SAVINGS_ICON_OPTIONS } from '../savings/SavingsIcon'
import { Button } from '../ui/Button'
import { Field, MoneyInput, Select, Textarea, TextInput } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

interface SavingsGoalModalProps {
  open: boolean
  goal: SavingsGoal | null
  onClose: () => void
}

export function SavingsGoalModal({ open, goal, onClose }: SavingsGoalModalProps) {
  const { dispatch } = useFinance()
  const { notify } = useToast()
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState(0)
  const [initialAmount, setInitialAmount] = useState(0)
  const [targetDate, setTargetDate] = useState('')
  const [color, setColor] = useState(SAVINGS_COLORS[0])
  const [icon, setIcon] = useState('shield')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    setName(goal?.name ?? '')
    setTargetAmount(goal?.targetAmount ?? 0)
    setInitialAmount(goal?.initialAmount ?? 0)
    setTargetDate(goal?.targetDate ?? '')
    setColor(goal?.color ?? SAVINGS_COLORS[0])
    setIcon(goal?.icon ?? 'shield')
    setNotes(goal?.notes ?? '')
  }, [open, goal])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      notify('Dê um nome para a sua meta.', 'error')
      return
    }
    if (targetAmount <= 0) {
      notify('O valor alvo precisa ser maior que zero.', 'error')
      return
    }
    const payload: SavingsGoal = {
      id: goal?.id ?? uid('goal'),
      name: name.trim(),
      targetAmount,
      initialAmount: Math.max(0, initialAmount),
      targetDate: targetDate || undefined,
      color,
      icon,
      notes: notes.trim() || undefined,
      createdAt: goal?.createdAt ?? new Date().toISOString(),
    }
    dispatch({ type: goal ? 'UPDATE_SAVINGS_GOAL' : 'ADD_SAVINGS_GOAL', payload })
    notify(goal ? 'Meta atualizada.' : 'Nova meta criada. Bom destino!')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Editar meta' : 'Nova meta de poupança'}
      description="Defina o objetivo, o prazo e quanto já está guardado hoje."
      eyebrow="Poupança"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="savings-goal-form">
            {goal ? 'Salvar meta' : 'Criar meta'}
          </Button>
        </>
      }
    >
      <form id="savings-goal-form" className="modal-form" onSubmit={handleSubmit}>
        <Field label="Nome da meta" htmlFor="goal-name" required>
          <TextInput
            id="goal-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Reserva de emergência"
            data-autofocus
          />
        </Field>

        <div className="form-grid">
          <Field label="Valor alvo" htmlFor="goal-target" required>
            <MoneyInput id="goal-target" value={targetAmount} onChange={setTargetAmount} />
          </Field>
          <Field
            label="Já guardado"
            htmlFor="goal-initial"
            hint="Valor que a meta já possui hoje."
          >
            <MoneyInput id="goal-initial" value={initialAmount} onChange={setInitialAmount} />
          </Field>
        </div>

        <Field label="Data alvo" htmlFor="goal-date" hint="Opcional. Usada para calcular o aporte mensal.">
          <TextInput
            id="goal-date"
            type="date"
            value={targetDate}
            onChange={(event) => setTargetDate(event.target.value)}
          />
        </Field>

        <div className="form-grid">
          <Field label="Ícone" htmlFor="goal-icon">
            <Select id="goal-icon" value={icon} onChange={(event) => setIcon(event.target.value)}>
              {SAVINGS_ICON_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Prévia" htmlFor="goal-preview">
            <div className="savings-goal-preview">
              <span
                className="savings-goal-icon"
                style={{ '--goal-color': color } as CSSProperties}
              >
                <SavingsIcon name={icon} size={17} />
              </span>
              <div>
                <strong>{name || 'Sua meta'}</strong>
                <span>de {formatCurrency(targetAmount)}</span>
              </div>
            </div>
          </Field>
        </div>

        <Field label="Cor" htmlFor="goal-color">
          <div className="savings-color-picker" id="goal-color">
            {SAVINGS_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                className={`savings-color ${color === option ? 'savings-color-active' : ''}`}
                style={{ backgroundColor: option }}
                onClick={() => setColor(option)}
                aria-label={`Selecionar cor ${option}`}
                aria-pressed={color === option}
              >
                {color === option ? <Check size={12} /> : null}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Observações" htmlFor="goal-notes">
          <Textarea
            id="goal-notes"
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="O que essa meta representa para você?"
          />
        </Field>

        <div className="form-callout form-callout-muted">
          <span className="form-callout-icon">
            <Target size={17} />
          </span>
          <div>
            <strong>Progresso atual</strong>
            <span>
              {formatCurrency(Math.max(0, initialAmount))} guardados de{' '}
              {formatCurrency(Math.max(0, targetAmount))}. Aportes e resgates podem ser registrados a
              qualquer momento.
            </span>
          </div>
        </div>
      </form>
    </Modal>
  )
}
