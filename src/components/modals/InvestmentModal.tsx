import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import {
  Bitcoin,
  Building2,
  House,
  Info,
  Landmark,
  Sprout,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { INVESTMENT_CLASSES, INDEXERS } from '../../config'
import { useFinance } from '../../context/FinanceContext'
import { useToast } from '../ui/Toast'
import { addMonthsISO } from '../../lib/dates'
import { uid } from '../../lib/finance'
import { formatCurrency, formatNumber, formatPercent } from '../../lib/format'
import type { Custody, Indexer, Investment, InvestmentClass } from '../../types'
import { Button } from '../ui/Button'
import { Field, MoneyInput, NumberInput, PercentInput, Select, Textarea, TextInput } from '../ui/Field'
import { Modal } from '../ui/Modal'

interface InvestmentModalProps {
  open: boolean
  investment?: Investment | null
  initialClass?: InvestmentClass
  onClose: () => void
}

interface FormState {
  class: InvestmentClass
  name: string
  ticker: string
  institution: string
  indexer: Indexer
  rate: number
  applicationDate: string
  maturityDate: string
  liquidity: string
  investedAmount: number
  currentValue: number
  sector: string
  segment: string
  quantity: number
  averagePrice: number
  currentPrice: number
  lastYield: number
  custody: Custody
  averagePriceUsd: number
  currentPriceUsd: number
  notes: string
}

const todayISO = () => new Date().toISOString().slice(0, 10)

const defaultForm = (investmentClass: InvestmentClass = 'renda-fixa'): FormState => ({
  class: investmentClass,
  name: '',
  ticker: '',
  institution: '',
  indexer: 'cdi',
  rate: 0,
  applicationDate: todayISO(),
  maturityDate: addMonthsISO(todayISO(), 24),
  liquidity: 'D+1',
  investedAmount: 0,
  currentValue: 0,
  sector: '',
  segment: 'Tijolo',
  quantity: 0,
  averagePrice: 0,
  currentPrice: 0,
  lastYield: 0,
  custody: 'exchange',
  averagePriceUsd: 0,
  currentPriceUsd: 0,
  notes: '',
})

const CLASS_ICONS: Record<InvestmentClass, typeof Landmark> = {
  'renda-fixa': Landmark,
  lca: Sprout,
  lci: House,
  acoes: TrendingUp,
  fiis: Building2,
  cripto: Bitcoin,
}

export function InvestmentModal({
  open,
  investment,
  initialClass = 'renda-fixa',
  onClose,
}: InvestmentModalProps) {
  const { data, dispatch } = useFinance()
  const { notify } = useToast()
  const [form, setForm] = useState<FormState>(() => defaultForm(initialClass))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const editing = Boolean(investment)
  const isFixed = form.class === 'renda-fixa' || form.class === 'lca' || form.class === 'lci'
  const isCrypto = form.class === 'cripto'
  const isFii = form.class === 'fiis'

  useEffect(() => {
    if (!open) return
    if (investment) {
      setForm({
        class: investment.class,
        name: investment.name,
        ticker: investment.ticker,
        institution: investment.institution ?? '',
        indexer: investment.indexer ?? 'cdi',
        rate: investment.rate ?? 0,
        applicationDate: investment.applicationDate ?? todayISO(),
        maturityDate: investment.maturityDate ?? addMonthsISO(todayISO(), 24),
        liquidity: investment.liquidity ?? 'D+1',
        investedAmount: investment.investedAmount ?? 0,
        currentValue: investment.currentValue ?? 0,
        sector: investment.sector ?? '',
        segment: investment.segment ?? 'Tijolo',
        quantity: investment.quantity ?? 0,
        averagePrice: investment.averagePrice ?? 0,
        currentPrice: investment.currentPrice ?? 0,
        lastYield: investment.lastYield ?? 0,
        custody: investment.custody ?? 'exchange',
        averagePriceUsd: investment.averagePriceUsd ?? 0,
        currentPriceUsd: investment.currentPriceUsd ?? 0,
        notes: investment.notes ?? '',
      })
    } else {
      setForm(defaultForm(initialClass))
    }
    setErrors({})
  }, [open, investment, initialClass])

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Informe o nome do ativo.'
    if (!isFixed && !form.ticker.trim()) next.ticker = 'Informe o ticker do ativo.'
    if (isFixed) {
      if (!form.institution.trim()) next.institution = 'Informe a instituição emissora.'
      if (form.investedAmount <= 0) next.investedAmount = 'Informe o valor aportado.'
      if (form.currentValue <= 0) next.currentValue = 'Informe o valor atualizado.'
      if (!form.applicationDate) next.applicationDate = 'Informe a data de aplicação.'
      if (!form.maturityDate) next.maturityDate = 'Informe o vencimento.'
    } else if (isCrypto) {
      if (form.quantity <= 0) next.quantity = 'Informe a quantidade.'
      if (form.averagePriceUsd <= 0) next.averagePriceUsd = 'Informe o preço médio em USD.'
      if (form.currentPriceUsd <= 0) next.currentPriceUsd = 'Informe a cotação atual em USD.'
    } else {
      if (form.quantity <= 0) next.quantity = 'Informe a quantidade.'
      if (form.averagePrice <= 0) next.averagePrice = 'Informe o preço médio.'
      if (form.currentPrice <= 0) next.currentPrice = 'Informe a cotação atual.'
      if (!isFii && !form.sector.trim()) next.sector = 'Informe o setor.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!validate()) return
    const ticker =
      form.ticker.trim().toUpperCase() ||
      form.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .join(' ')
        .toUpperCase()
    const base: Investment = {
      id: investment?.id ?? uid('inv'),
      class: form.class,
      name: form.name.trim(),
      ticker,
      notes: form.notes.trim() || undefined,
      createdAt: investment?.createdAt ?? new Date().toISOString(),
    }
    let payload: Investment
    if (isFixed) {
      payload = {
        ...base,
        institution: form.institution.trim(),
        indexer: form.indexer,
        rate: form.rate,
        applicationDate: form.applicationDate,
        maturityDate: form.maturityDate,
        liquidity: form.liquidity,
        investedAmount: form.investedAmount,
        currentValue: form.currentValue,
      }
    } else if (isCrypto) {
      payload = {
        ...base,
        custody: form.custody,
        quantity: form.quantity,
        averagePriceUsd: form.averagePriceUsd,
        currentPriceUsd: form.currentPriceUsd,
      }
    } else if (isFii) {
      payload = {
        ...base,
        segment: form.segment,
        quantity: form.quantity,
        averagePrice: form.averagePrice,
        currentPrice: form.currentPrice,
        lastYield: form.lastYield,
      }
    } else {
      payload = {
        ...base,
        sector: form.sector.trim(),
        quantity: form.quantity,
        averagePrice: form.averagePrice,
        currentPrice: form.currentPrice,
      }
    }
    dispatch({ type: editing ? 'UPDATE_INVESTMENT' : 'ADD_INVESTMENT', payload })
    notify(editing ? 'Posição atualizada com sucesso.' : 'Novo ativo adicionado à carteira.')
    onClose()
  }

  const variableCost = form.quantity * (isCrypto ? form.averagePriceUsd : form.averagePrice)
  const variableCurrent = form.quantity * (isCrypto ? form.currentPriceUsd : form.currentPrice)
  const fiiMonthlyYield =
    isFii && form.currentPrice > 0 ? (form.lastYield / form.currentPrice) * 100 : 0
  const selectedClass = INVESTMENT_CLASSES.find((item) => item.key === form.class)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar posição' : 'Novo investimento'}
      description={
        editing
          ? 'Atualize os dados da posição. Aportes e resgates podem ser registrados na carteira.'
          : 'Adicione um ativo à sua carteira multi-classe.'
      }
      eyebrow="Carteira"
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="investment-form">
            {editing ? 'Salvar posição' : 'Adicionar à carteira'}
          </Button>
        </>
      }
    >
      <form id="investment-form" onSubmit={handleSubmit} className="modal-form">
        <div className="investment-class-picker">
          {INVESTMENT_CLASSES.map((investmentClass) => {
            const Icon = CLASS_ICONS[investmentClass.key]
            return (
              <button
                type="button"
                key={investmentClass.key}
                className={`asset-class-option ${form.class === investmentClass.key ? 'asset-class-option-active' : ''}`.trim()}
                style={{ '--class-color': investmentClass.color } as CSSProperties}
                onClick={() => update('class', investmentClass.key)}
                disabled={editing}
                aria-pressed={form.class === investmentClass.key}
              >
                <span className="asset-class-icon">
                  <Icon size={17} />
                </span>
                <span className="asset-class-copy">
                  <strong>{investmentClass.label}</strong>
                  <span>{investmentClass.description}</span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="form-section-title">
          <span>Dados da posição</span>
          <span className="form-section-hint">{selectedClass?.description}</span>
        </div>

        <div className="form-grid">
          {!isFixed ? (
            <Field label="Ticker" htmlFor="investment-ticker" required error={errors.ticker}>
              <TextInput
                id="investment-ticker"
                placeholder={isCrypto ? 'BTC' : isFii ? 'HGLG11' : 'PETR4'}
                value={form.ticker}
                onChange={(event) => update('ticker', event.target.value.toUpperCase())}
                maxLength={16}
                data-autofocus
                invalid={Boolean(errors.ticker)}
              />
            </Field>
          ) : null}

          <Field
            label={isFixed ? 'Nome do título' : 'Nome do ativo'}
            htmlFor="investment-name"
            required
            error={errors.name}
            className={isFixed ? '' : 'span-2'}
          >
            <TextInput
              id="investment-name"
              placeholder={
                isFixed
                  ? 'Ex.: CDB Prefixado 2027'
                  : isCrypto
                    ? 'Ex.: Bitcoin'
                    : isFii
                      ? 'Ex.: CSHG Logística'
                      : 'Ex.: Petrobras PN'
              }
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              data-autofocus={isFixed}
              invalid={Boolean(errors.name)}
            />
          </Field>

          {isFixed ? (
            <>
              <Field label="Instituição" htmlFor="investment-institution" required error={errors.institution}>
                <TextInput
                  id="investment-institution"
                  placeholder="Banco, Tesouro ou emissor"
                  value={form.institution}
                  onChange={(event) => update('institution', event.target.value)}
                  invalid={Boolean(errors.institution)}
                />
              </Field>

              <Field label="Indexador" htmlFor="investment-indexer">
                <Select
                  id="investment-indexer"
                  value={form.indexer}
                  onChange={(event) => update('indexer', event.target.value as Indexer)}
                >
                  {INDEXERS.map((indexer) => (
                    <option value={indexer.value} key={indexer.value}>
                      {indexer.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label={
                  form.indexer === 'cdi'
                    ? 'Taxa (% do CDI)'
                    : form.indexer === 'prefixado'
                      ? 'Taxa contratada (% a.a.)'
                      : `Taxa (${form.indexer === 'selic' ? 'Selic' : 'IPCA'} + %)`
                }
                htmlFor="investment-rate"
              >
                <PercentInput
                  id="investment-rate"
                  value={form.rate}
                  onChange={(rate) => update('rate', rate)}
                />
              </Field>

              <Field label="Liquidez / carência" htmlFor="investment-liquidity">
                <Select
                  id="investment-liquidity"
                  value={form.liquidity}
                  onChange={(event) => update('liquidity', event.target.value)}
                >
                  <option value="D+0">D+0</option>
                  <option value="D+1">D+1</option>
                  <option value="D+7">D+7</option>
                  <option value="D+30">D+30</option>
                  <option value="D+90">D+90</option>
                  <option value="No vencimento">No vencimento</option>
                </Select>
              </Field>

              <Field label="Data de aplicação" htmlFor="investment-application" required error={errors.applicationDate}>
                <TextInput
                  id="investment-application"
                  type="date"
                  value={form.applicationDate}
                  onChange={(event) => update('applicationDate', event.target.value)}
                  invalid={Boolean(errors.applicationDate)}
                />
              </Field>

              <Field label="Vencimento" htmlFor="investment-maturity" required error={errors.maturityDate}>
                <TextInput
                  id="investment-maturity"
                  type="date"
                  value={form.maturityDate}
                  onChange={(event) => update('maturityDate', event.target.value)}
                  invalid={Boolean(errors.maturityDate)}
                />
              </Field>

              <Field label="Valor aportado" htmlFor="investment-invested" required error={errors.investedAmount}>
                <MoneyInput
                  id="investment-invested"
                  value={form.investedAmount}
                  onChange={(value) => update('investedAmount', value)}
                  invalid={Boolean(errors.investedAmount)}
                />
              </Field>

              <Field
                label="Valor atualizado / curva"
                htmlFor="investment-current"
                required
                error={errors.currentValue}
                hint="Valor bruto atual, incluindo rendimento acumulado."
              >
                <MoneyInput
                  id="investment-current"
                  value={form.currentValue}
                  onChange={(value) => update('currentValue', value)}
                  invalid={Boolean(errors.currentValue)}
                />
              </Field>
            </>
          ) : isCrypto ? (
            <>
              <Field label="Quantidade" htmlFor="investment-quantity" required error={errors.quantity}>
                <NumberInput
                  id="investment-quantity"
                  value={form.quantity}
                  onChange={(value) => update('quantity', value)}
                  decimals={8}
                  min={0}
                  invalid={Boolean(errors.quantity)}
                />
              </Field>

              <Field label="Custódia" htmlFor="investment-custody">
                <Select
                  id="investment-custody"
                  value={form.custody}
                  onChange={(event) => update('custody', event.target.value as Custody)}
                >
                  <option value="exchange">Exchange</option>
                  <option value="wallet">Carteira própria</option>
                </Select>
              </Field>

              <Field label="Preço médio (US$)" htmlFor="investment-average-usd" required error={errors.averagePriceUsd}>
                <MoneyInput
                  id="investment-average-usd"
                  currency="USD"
                  value={form.averagePriceUsd}
                  onChange={(value) => update('averagePriceUsd', value)}
                  invalid={Boolean(errors.averagePriceUsd)}
                />
              </Field>

              <Field label="Cotação atual (US$)" htmlFor="investment-current-usd" required error={errors.currentPriceUsd}>
                <MoneyInput
                  id="investment-current-usd"
                  currency="USD"
                  value={form.currentPriceUsd}
                  onChange={(value) => update('currentPriceUsd', value)}
                  invalid={Boolean(errors.currentPriceUsd)}
                />
              </Field>
            </>
          ) : (
            <>
              <Field
                label={isFii ? 'Segmento' : 'Setor'}
                htmlFor="investment-sector"
                required={!isFii}
                error={errors.sector}
              >
                {isFii ? (
                  <Select
                    id="investment-sector"
                    value={form.segment}
                    onChange={(event) => update('segment', event.target.value)}
                  >
                    <option value="Tijolo">Tijolo</option>
                    <option value="Papel">Papel</option>
                    <option value="Híbrido">Híbrido</option>
                    <option value="Fiagro">Fiagro</option>
                    <option value="FoF">FoF</option>
                    <option value="Desenvolvimento">Desenvolvimento</option>
                  </Select>
                ) : (
                  <TextInput
                    id="investment-sector"
                    placeholder="Ex.: Bancos, energia, tecnologia"
                    value={form.sector}
                    onChange={(event) => update('sector', event.target.value)}
                    invalid={Boolean(errors.sector)}
                  />
                )}
              </Field>

              <Field label={isFii ? 'Quantidade de cotas' : 'Quantidade'} htmlFor="investment-quantity" required error={errors.quantity}>
                <NumberInput
                  id="investment-quantity"
                  value={form.quantity}
                  onChange={(value) => update('quantity', value)}
                  decimals={isFii ? 0 : 2}
                  min={0}
                  invalid={Boolean(errors.quantity)}
                />
              </Field>

              <Field label="Preço médio (R$)" htmlFor="investment-average-price" required error={errors.averagePrice}>
                <MoneyInput
                  id="investment-average-price"
                  value={form.averagePrice}
                  onChange={(value) => update('averagePrice', value)}
                  invalid={Boolean(errors.averagePrice)}
                />
              </Field>

              <Field label="Cotação atual (R$)" htmlFor="investment-current-price" required error={errors.currentPrice}>
                <MoneyInput
                  id="investment-current-price"
                  value={form.currentPrice}
                  onChange={(value) => update('currentPrice', value)}
                  invalid={Boolean(errors.currentPrice)}
                />
              </Field>

              {isFii ? (
                <Field
                  label="Último rendimento por cota"
                  htmlFor="investment-last-yield"
                  hint="Rendimento mensal distribuído por cota."
                >
                  <MoneyInput
                    id="investment-last-yield"
                    value={form.lastYield}
                    onChange={(value) => update('lastYield', value)}
                  />
                </Field>
              ) : null}
            </>
          )}

          <Field label="Observações" htmlFor="investment-notes" className="span-2">
            <Textarea
              id="investment-notes"
              rows={2}
              placeholder="Tese de investimento, custódia ou detalhes da posição"
              value={form.notes}
              onChange={(event) => update('notes', event.target.value)}
            />
          </Field>
        </div>

        {isFixed && (form.class === 'lca' || form.class === 'lci') ? (
          <div className="form-callout">
            <span className="form-callout-icon">
              <Info size={17} />
            </span>
            <div>
              <strong>Isenção de IR para pessoa física</strong>
              <span>
                {form.class === 'lca' ? 'LCA' : 'LCI'} é isenta de imposto de renda para PF. O
                rendimento líquido é integral.
              </span>
            </div>
          </div>
        ) : null}

        {isCrypto ? (
          <div className="form-callout form-callout-muted">
            <span className="form-callout-icon">
              <Wallet size={17} />
            </span>
            <div>
              <strong>
                {formatCurrency(variableCurrent, 'USD')} · {formatCurrency(variableCurrent * data.settings.usdRate)}
              </strong>
              <span>
                Custo de {formatCurrency(variableCost, 'USD')} · cotação do dólar a{' '}
                {formatCurrency(data.settings.usdRate)}. A variação cambial é separada da performance
                do ativo.
              </span>
            </div>
          </div>
        ) : !isFixed ? (
          <div className="form-callout form-callout-muted">
            <span className="form-callout-icon">
              <TrendingUp size={17} />
            </span>
            <div>
              <strong>
                Posição de {formatCurrency(variableCurrent)} ·{' '}
                {formatPercent(variableCost > 0 ? ((variableCurrent - variableCost) / variableCost) * 100 : 0, 1, true)}
              </strong>
              <span>
                Custo de {formatCurrency(variableCost)}.{' '}
                {isFii
                  ? `Dividend yield mensal de ${formatPercent(fiiMonthlyYield, 2)} · anualizado ${formatPercent(fiiMonthlyYield * 12, 1)}.`
                  : 'Aportes, resgates e proventos podem ser registrados na carteira.'}
              </span>
            </div>
          </div>
        ) : (
          <div className="form-callout form-callout-muted">
            <span className="form-callout-icon">
              <Info size={17} />
            </span>
            <div>
              <strong>
                Rendimento acumulado de{' '}
                {formatCurrency(form.currentValue - form.investedAmount)} ·{' '}
                {formatPercent(form.investedAmount > 0 ? ((form.currentValue - form.investedAmount) / form.investedAmount) * 100 : 0, 1, true)}
              </strong>
              <span>
                Atualize o valor atualizado periodicamente para refletir a curva do título.
              </span>
            </div>
          </div>
        )}
      </form>
    </Modal>
  )
}
