import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownLeft, ArrowUpRight, CalendarClock, CreditCard, Repeat2 } from 'lucide-react'
import { CARDS, EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../../config'
import { useFinance } from '../../context/FinanceContext'
import { useToast } from '../../components/ui/Toast'
import { addMonthsISO, formatDateFull } from '../../lib/dates'
import { uid } from '../../lib/finance'
import { formatCurrency } from '../../lib/format'
import type {
  PaymentMethod,
  Recurrence,
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../types'
import { Button } from '../ui/Button'
import { Field, MoneyInput, Select, Textarea, TextInput } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { SegmentedControl } from '../ui/SegmentedControl'

interface TransactionModalProps {
  open: boolean
  transaction?: Transaction | null
  onClose: () => void
}

interface FormState {
  type: TransactionType
  description: string
  amount: number
  date: string
  category: string
  subcategory: string
  paymentMethod: PaymentMethod
  status: TransactionStatus
  recurrence: Recurrence
  card: string
  installments: number
  notes: string
}

const todayISO = () => new Date().toISOString().slice(0, 10)

const defaultForm = (): FormState => ({
  type: 'despesa',
  description: '',
  amount: 0,
  date: todayISO(),
  category: EXPENSE_CATEGORIES[0].name,
  subcategory: EXPENSE_CATEGORIES[0].subcategories[0],
  paymentMethod: 'pix',
  status: 'pago',
  recurrence: 'unico',
  card: '',
  installments: 2,
  notes: '',
})

export function TransactionModal({ open, transaction, onClose }: TransactionModalProps) {
  const { dispatch } = useFinance()
  const { notify } = useToast()
  const [form, setForm] = useState<FormState>(defaultForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const editing = Boolean(transaction)

  useEffect(() => {
    if (!open) return
    if (transaction) {
      setForm({
        type: transaction.type,
        description: transaction.description,
        amount: transaction.amount,
        date: transaction.date,
        category: transaction.category,
        subcategory: transaction.subcategory,
        paymentMethod: transaction.paymentMethod,
        status: transaction.status,
        recurrence: transaction.recurrence,
        card: transaction.card ?? '',
        installments: transaction.installmentTotal ?? 2,
        notes: transaction.notes ?? '',
      })
    } else {
      setForm(defaultForm())
    }
    setErrors({})
  }, [open, transaction])

  const categories = form.type === 'receita' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  const categoryMeta = categories.find((category) => category.name === form.category) ?? categories[0]
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const handleTypeChange = (type: TransactionType) => {
    const list = type === 'receita' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
    setForm((current) => ({
      ...current,
      type,
      category: list[0].name,
      subcategory: list[0].subcategories[0],
      recurrence: type === 'receita' ? 'unico' : current.recurrence,
      status: type === 'receita' ? 'pago' : current.status,
    }))
    setErrors({})
  }

  const handleCategoryChange = (name: string) => {
    const meta = categories.find((category) => category.name === name) ?? categories[0]
    setForm((current) => ({
      ...current,
      category: name,
      subcategory: meta.subcategories[0] ?? '',
    }))
  }

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {}
    if (!form.description.trim()) nextErrors.description = 'Informe uma descrição.'
    if (!form.amount || form.amount <= 0) nextErrors.amount = 'Informe um valor maior que zero.'
    if (!form.date) nextErrors.date = 'Selecione uma data.'
    if (!form.category) nextErrors.category = 'Selecione uma categoria.'
    if (!form.subcategory) nextErrors.subcategory = 'Selecione uma subcategoria.'
    if (form.paymentMethod === 'credito' && !form.card) nextErrors.card = 'Selecione o cartão.'
    if (form.recurrence === 'parcelado' && (!form.installments || form.installments < 2)) {
      nextErrors.installments = 'Informe ao menos 2 parcelas.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!validate()) return
    const baseTransaction = {
      type: form.type,
      description: form.description.trim(),
      amount: form.amount,
      date: form.date,
      category: form.category,
      subcategory: form.subcategory,
      paymentMethod: form.paymentMethod,
      status: form.status,
      recurrence: form.recurrence,
      card: form.paymentMethod === 'credito' ? form.card : undefined,
      notes: form.notes.trim() || undefined,
    }

    if (editing && transaction) {
      dispatch({
        type: 'UPDATE_TRANSACTION',
        payload: {
          ...transaction,
          ...baseTransaction,
          installmentNumber: transaction.installmentNumber,
          installmentTotal: transaction.installmentTotal,
          purchaseId: transaction.purchaseId,
        },
      })
      notify('Lançamento atualizado com sucesso.')
      onClose()
      return
    }

    if (form.recurrence === 'parcelado' && form.installments >= 2) {
      const purchaseId = uid('purchase')
      const total = form.amount
      const installmentAmount = Math.floor((total / form.installments) * 100) / 100
      const transactions: Transaction[] = Array.from({ length: form.installments }, (_, index) => {
        const isLast = index === form.installments - 1
        const amount = isLast
          ? Math.round((total - installmentAmount * (form.installments - 1)) * 100) / 100
          : installmentAmount
        return {
          ...baseTransaction,
          id: uid('tx'),
          amount,
          date: addMonthsISO(form.date, index),
          status: index === 0 ? form.status : 'pendente',
          recurrence: 'parcelado',
          installmentNumber: index + 1,
          installmentTotal: form.installments,
          purchaseId,
          createdAt: new Date().toISOString(),
        }
      })
      dispatch({ type: 'ADD_TRANSACTIONS', payload: transactions })
      notify(`${form.installments} parcelas adicionadas ao extrato.`)
    } else {
      const newTransaction: Transaction = {
        ...baseTransaction,
        id: uid('tx'),
        recurrence: form.recurrence === 'parcelado' ? 'unico' : form.recurrence,
        createdAt: new Date().toISOString(),
      }
      dispatch({ type: 'ADD_TRANSACTIONS', payload: [newTransaction] })
      notify('Lançamento adicionado com sucesso.')
    }
    onClose()
  }

  const installmentPreview = form.installments > 0 ? form.amount / form.installments : 0

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar lançamento' : 'Novo lançamento'}
      description={
        editing
          ? transaction?.installmentNumber
            ? `Parcela ${transaction.installmentNumber} de ${transaction.installmentTotal} · ${formatDateFull(transaction.date)}`
            : `Registrado em ${transaction ? formatDateFull(transaction.date) : ''}`
          : 'Registre uma movimentação no seu fluxo de caixa.'
      }
      eyebrow={editing ? 'Extrato' : 'Fluxo de caixa'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="transaction-form">
            {editing ? 'Salvar alterações' : form.recurrence === 'parcelado' ? 'Adicionar parcelas' : 'Adicionar lançamento'}
          </Button>
        </>
      }
    >
      <form id="transaction-form" onSubmit={handleSubmit} className="modal-form">
        <div className="type-toggle-row">
          <SegmentedControl
            ariaLabel="Tipo de lançamento"
            fullWidth
            value={form.type}
            onChange={handleTypeChange}
            options={[
              {
                value: 'receita',
                label: 'Receita',
                icon: <ArrowDownLeft size={15} />,
              },
              {
                value: 'despesa',
                label: 'Despesa',
                icon: <ArrowUpRight size={15} />,
              },
            ]}
          />
        </div>

        <div className="form-grid">
          <Field label="Descrição" htmlFor="transaction-description" required error={errors.description} className="span-2">
            <TextInput
              id="transaction-description"
              placeholder={form.type === 'receita' ? 'Ex.: Salário, projeto, reembolso' : 'Ex.: Mercado, aluguel, viagem'}
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              data-autofocus
              invalid={Boolean(errors.description)}
            />
          </Field>

          <Field label="Valor" htmlFor="transaction-amount" required error={errors.amount}>
            <MoneyInput
              id="transaction-amount"
              value={form.amount}
              onChange={(amount) => update('amount', amount)}
              invalid={Boolean(errors.amount)}
            />
          </Field>

          <Field label="Data" htmlFor="transaction-date" required error={errors.date}>
            <TextInput
              id="transaction-date"
              type="date"
              value={form.date}
              onChange={(event) => update('date', event.target.value)}
              invalid={Boolean(errors.date)}
            />
          </Field>

          <Field label="Categoria" htmlFor="transaction-category" required error={errors.category}>
            <Select
              id="transaction-category"
              value={form.category}
              onChange={(event) => handleCategoryChange(event.target.value)}
            >
              {categories.map((category) => (
                <option value={category.name} key={category.name}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Subcategoria" htmlFor="transaction-subcategory" required error={errors.subcategory}>
            <Select
              id="transaction-subcategory"
              value={form.subcategory}
              onChange={(event) => update('subcategory', event.target.value)}
            >
              {(categoryMeta?.subcategories ?? []).map((subcategory) => (
                <option value={subcategory} key={subcategory}>
                  {subcategory}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Forma de pagamento" htmlFor="transaction-payment" required>
            <Select
              id="transaction-payment"
              value={form.paymentMethod}
              onChange={(event) => {
                const method = event.target.value as PaymentMethod
                setForm((current) => ({
                  ...current,
                  paymentMethod: method,
                  card: method === 'credito' ? current.card || CARDS[0].name : '',
                }))
              }}
            >
              {PAYMENT_METHODS.map((method) => (
                <option value={method.value} key={method.value}>
                  {method.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Status" htmlFor="transaction-status">
            <Select
              id="transaction-status"
              value={form.status}
              onChange={(event) => update('status', event.target.value as TransactionStatus)}
            >
              <option value="pago">{form.type === 'receita' ? 'Recebido' : 'Pago'}</option>
              <option value="pendente">{form.type === 'receita' ? 'A receber' : 'Pendente / agendado'}</option>
            </Select>
          </Field>

          {form.paymentMethod === 'credito' ? (
            <Field label="Cartão" htmlFor="transaction-card" required error={errors.card}>
              <Select
                id="transaction-card"
                value={form.card}
                onChange={(event) => update('card', event.target.value)}
              >
                <option value="">Selecione o cartão</option>
                {CARDS.map((card) => (
                  <option value={card.name} key={card.id}>
                    {card.name} · ••{card.last4}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          <Field
            label="Recorrência"
            htmlFor="transaction-recurrence"
            hint={
              form.recurrence === 'parcelado'
                ? 'As parcelas futuras serão criadas automaticamente.'
                : form.recurrence === 'fixo'
                  ? 'Marcação para despesas recorrentes mensais.'
                  : undefined
            }
          >
            <Select
              id="transaction-recurrence"
              value={form.recurrence}
              onChange={(event) => update('recurrence', event.target.value as Recurrence)}
              disabled={editing}
            >
              <option value="unico">Único</option>
              <option value="fixo">Fixo mensal</option>
              <option value="parcelado">Parcelado</option>
            </Select>
          </Field>

          {form.recurrence === 'parcelado' && !editing ? (
            <Field label="Número de parcelas" htmlFor="transaction-installments" required error={errors.installments}>
              <TextInput
                id="transaction-installments"
                type="number"
                min={2}
                max={48}
                value={form.installments}
                onChange={(event) =>
                  update('installments', Math.max(2, Math.min(48, Number(event.target.value) || 2)))
                }
              />
            </Field>
          ) : null}

          <Field label="Observações" htmlFor="transaction-notes" className="span-2">
            <Textarea
              id="transaction-notes"
              rows={3}
              placeholder="Detalhes opcionais sobre o lançamento"
              value={form.notes}
              onChange={(event) => update('notes', event.target.value)}
            />
          </Field>
        </div>

        {form.recurrence === 'parcelado' && !editing ? (
          <div className="form-callout">
            <span className="form-callout-icon">
              <CreditCard size={17} />
            </span>
            <div>
              <strong>
                {form.installments}x de {formatCurrency(installmentPreview)}
              </strong>
              <span>
                Total de {formatCurrency(form.amount)} · primeira parcela em {formatDateFull(form.date)}
              </span>
            </div>
          </div>
        ) : (
          <div className="form-callout form-callout-muted">
            <span className="form-callout-icon">
              {form.recurrence === 'fixo' ? <Repeat2 size={17} /> : <CalendarClock size={17} />}
            </span>
            <div>
              <strong>{form.recurrence === 'fixo' ? 'Lançamento recorrente' : 'Lançamento único'}</strong>
              <span>
                {form.recurrence === 'fixo'
                  ? 'A recorrência será sinalizada no extrato.'
                  : 'O valor será considerado uma única vez no fluxo de caixa.'}
              </span>
            </div>
          </div>
        )}
      </form>
    </Modal>
  )
}
