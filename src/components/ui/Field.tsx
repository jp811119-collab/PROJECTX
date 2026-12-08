import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { useEffect, useRef, useState } from 'react'
import { formatInputNumber, formatNumber, parseLocaleNumber } from '../../lib/format'

interface FieldProps {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function Field({ label, htmlFor, hint, error, required, children, className = '' }: FieldProps) {
  return (
    <div className={`field ${className}`.trim()}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required ? <span className="required-mark">*</span> : null}
      </label>
      {children}
      {error ? <span className="field-error">{error}</span> : null}
      {!error && hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  )
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export function TextInput({ className = '', invalid, ...props }: TextInputProps) {
  return <input className={`input ${invalid ? 'input-invalid' : ''} ${className}`.trim()} {...props} />
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  children: ReactNode
}

export function Select({ className = '', children, ...props }: SelectProps) {
  return (
    <div className={`select-wrap ${className}`.trim()}>
      <select className="select" {...props}>
        {children}
      </select>
      <svg className="select-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`input textarea ${className}`.trim()} {...props} />
}

interface MoneyInputProps {
  id?: string
  value: number
  onChange: (value: number) => void
  currency?: 'BRL' | 'USD'
  placeholder?: string
  autoFocus?: boolean
  disabled?: boolean
  invalid?: boolean
  'data-autofocus'?: boolean
}

export function MoneyInput({
  id,
  value,
  onChange,
  currency = 'BRL',
  placeholder = '0,00',
  autoFocus,
  disabled,
  invalid,
  'data-autofocus': dataAutofocus,
}: MoneyInputProps) {
  const [display, setDisplay] = useState(() => formatNumber(value))
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!focused) setDisplay(formatNumber(value))
  }, [value, focused])

  return (
    <div className={`money-input ${invalid ? 'money-input-invalid' : ''}`.trim()}>
      <span className="money-prefix">{currency === 'BRL' ? 'R$' : 'US$'}</span>
      <input
        ref={inputRef}
        id={id}
        className="money-field"
        type="text"
        inputMode="decimal"
        value={display}
        placeholder={placeholder}
        autoFocus={autoFocus}
        data-autofocus={dataAutofocus}
        disabled={disabled}
        onChange={(event) => {
          const raw = event.target.value
          setDisplay(raw)
          onChange(parseLocaleNumber(raw))
        }}
        onFocus={() => {
          setFocused(true)
          setDisplay(value ? formatInputNumber(value) : '')
          window.setTimeout(() => inputRef.current?.select(), 10)
        }}
        onBlur={() => {
          setFocused(false)
          setDisplay(formatNumber(value))
        }}
      />
    </div>
  )
}

interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number
  onChange: (value: number) => void
  suffix?: string
  decimals?: number
  invalid?: boolean
}

export function NumberInput({
  value,
  onChange,
  suffix,
  decimals = 2,
  className = '',
  invalid,
  ...props
}: NumberInputProps) {
  return (
    <div className={`number-input ${className}`.trim()}>
      <input
        className={`input ${invalid ? 'input-invalid' : ''}`.trim()}
        type="number"
        inputMode="decimal"
        step={decimals > 0 ? `0.${'0'.repeat(decimals - 1)}1` : '1'}
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Number.parseFloat(event.target.value) || 0)}
        {...props}
      />
      {suffix ? <span className="number-suffix">{suffix}</span> : null}
    </div>
  )
}

interface PercentInputProps {
  id?: string
  value: number
  onChange: (value: number) => void
  placeholder?: string
  invalid?: boolean
}

export function PercentInput({ id, value, onChange, placeholder = '0,00', invalid }: PercentInputProps) {
  return (
    <div className={`number-input percent-input ${invalid ? 'money-input-invalid' : ''}`.trim()}>
      <input
        id={id}
        className="input"
        type="text"
        inputMode="decimal"
        value={value ? String(value).replace('.', ',') : ''}
        placeholder={placeholder}
        onChange={(event) => onChange(parseLocaleNumber(event.target.value))}
      />
      <span className="number-suffix">%</span>
    </div>
  )
}
