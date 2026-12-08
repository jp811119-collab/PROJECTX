import { useEffect, useState, type FormEvent } from 'react'
import { EXPENSE_CATEGORIES } from '../../config'
import { useFinance } from '../../context/FinanceContext'
import { useToast } from '../ui/Toast'
import { currentMonthKey, monthLabel } from '../../lib/dates'
import { getBudgetProgress } from '../../lib/finance'
import { formatCurrency } from '../../lib/format'
import { Button } from '../ui/Button'
import { MoneyInput } from '../ui/Field'
import { Modal } from '../ui/Modal'

interface BudgetModalProps {
  open: boolean
  onClose: () => void
}

export function BudgetModal({ open, onClose }: BudgetModalProps) {
  const { data, dispatch } = useFinance()
  const { notify } = useToast()
  const [budgets, setBudgets] = useState<Record<string, number>>(data.budgets)
  const month = currentMonthKey()
  const progress = getBudgetProgress(data.transactions, budgets, month)
  const totalBudget = Object.values(budgets).reduce((total, value) => total + value, 0)

  useEffect(() => {
    if (open) setBudgets(data.budgets)
  }, [open, data.budgets])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    dispatch({ type: 'SET_BUDGETS', payload: budgets })
    notify('Orçamentos mensais atualizados.')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Orçamento mensal"
      description={`Defina os limites por categoria para ${monthLabel(month, 'long')}.`}
      eyebrow="Planejamento"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="budget-form">
            Salvar orçamentos
          </Button>
        </>
      }
    >
      <form id="budget-form" onSubmit={handleSubmit}>
        <div className="budget-editor">
          {EXPENSE_CATEGORIES.map((category) => {
            const row = progress.find((item) => item.category === category.name)
            return (
              <div className="budget-editor-row" key={category.name}>
                <span className="budget-editor-dot" style={{ backgroundColor: category.color }} />
                <div className="budget-editor-copy">
                  <strong>{category.name}</strong>
                  <span>
                    Realizado: {formatCurrency(row?.spent ?? 0)}
                    {row?.budget ? ` · ${Math.round((row.spent / row.budget) * 100)}%` : ''}
                  </span>
                </div>
                <div className="budget-editor-input">
                  <MoneyInput
                    value={budgets[category.name] ?? 0}
                    onChange={(value) =>
                      setBudgets((current) => ({
                        ...current,
                        [category.name]: Math.max(0, value),
                      }))
                    }
                  />
                </div>
              </div>
            )
          })}
        </div>
        <div className="budget-editor-total">
          <span>Orçamento total mensal</span>
          <strong>{formatCurrency(totalBudget)}</strong>
        </div>
      </form>
    </Modal>
  )
}
