import { useEffect, useState, type FormEvent } from 'react'
import { DollarSign, Info } from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import { useToast } from '../ui/Toast'
import { formatCurrency } from '../../lib/format'
import { Button } from '../ui/Button'
import { MoneyInput } from '../ui/Field'
import { Modal } from '../ui/Modal'

interface UsdRateModalProps {
  open: boolean
  onClose: () => void
}

export function UsdRateModal({ open, onClose }: UsdRateModalProps) {
  const { data, dispatch, portfolio } = useFinance()
  const { notify } = useToast()
  const [rate, setRate] = useState(data.settings.usdRate)

  useEffect(() => {
    if (open) setRate(data.settings.usdRate)
  }, [open, data.settings.usdRate])

  const cryptoInvestments = data.investments.filter((investment) => investment.class === 'cripto')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (rate <= 0) {
      notify('A cotação do dólar precisa ser maior que zero.', 'error')
      return
    }
    dispatch({ type: 'UPDATE_SETTINGS', payload: { usdRate: rate } })
    notify('Cotação do dólar atualizada.')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cotação do dólar"
      description="Defina a taxa de conversão usada para os ativos internacionais."
      eyebrow="Preferências"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="usd-rate-form">
            Salvar cotação
          </Button>
        </>
      }
    >
      <form id="usd-rate-form" onSubmit={handleSubmit} className="modal-form">
        <div className="usd-rate-illustration">
          <span className="usd-rate-icon">
            <DollarSign size={22} />
          </span>
          <div>
            <span>Dólar de referência</span>
            <strong>US$ 1,00</strong>
          </div>
        </div>
        <label className="field">
          <span className="field-label">Taxa em reais (BRL)</span>
          <MoneyInput value={rate} onChange={setRate} autoFocus />
        </label>
        <div className="form-callout form-callout-muted">
          <span className="form-callout-icon">
            <Info size={17} />
          </span>
          <div>
            <strong>Impacto na carteira</strong>
            <span>
              {cryptoInvestments.length} ativos em cripto · valor atual convertido de{' '}
              {formatCurrency(portfolio.currentUsd, 'USD')} para {formatCurrency(portfolio.current)}.
              A alteração do câmbio não mistura a performance em dólar do ativo.
            </span>
          </div>
        </div>
      </form>
    </Modal>
  )
}
