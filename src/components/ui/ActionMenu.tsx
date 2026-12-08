import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreHorizontal } from 'lucide-react'
import { IconButton } from './Button'

export interface ActionMenuItem {
  label: string
  icon?: ReactNode
  onClick: () => void
  tone?: 'default' | 'danger'
  divider?: boolean
  disabled?: boolean
}

interface ActionMenuProps {
  items: ActionMenuItem[]
  label?: string
}

export function ActionMenu({ items, label = 'Mais ações' }: ActionMenuProps) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const updatePosition = () => {
      if (!buttonRef.current) return
      const rect = buttonRef.current.getBoundingClientRect()
      const menuWidth = 194
      const menuHeight = Math.min(58 + items.length * 40, 300)
      const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12))
      const top = rect.bottom + 8 + menuHeight > window.innerHeight ? Math.max(12, rect.top - menuHeight - 8) : rect.bottom + 8
      setPosition({ top, left })
    }
    updatePosition()
    const handlePointerDown = (event: PointerEvent) => {
      if (
        !menuRef.current?.contains(event.target as Node) &&
        !buttonRef.current?.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, items.length])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`icon-btn icon-btn-sm action-trigger ${open ? 'action-trigger-open' : ''}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <MoreHorizontal size={18} />
      </button>
      {open && position
        ? createPortal(
            <div
              ref={menuRef}
              className="action-menu"
              role="menu"
              style={{ top: position.top, left: position.left }}
            >
              {items.map((item, index) => (
                <button
                  key={`${item.label}-${index}`}
                  type="button"
                  role="menuitem"
                  className={`action-menu-item ${item.tone === 'danger' ? 'action-menu-danger' : ''} ${item.divider ? 'action-menu-divider' : ''}`.trim()}
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false)
                    item.onClick()
                  }}
                >
                  {item.icon ? <span className="action-menu-icon">{item.icon}</span> : null}
                  {item.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
