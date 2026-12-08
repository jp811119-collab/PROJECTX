import {
  Car,
  Gift,
  GraduationCap,
  House,
  Plane,
  ShieldCheck,
  Target,
  Wallet,
} from 'lucide-react'

export const SAVINGS_ICON_OPTIONS = [
  { value: 'shield', label: 'Reserva' },
  { value: 'plane', label: 'Viagem' },
  { value: 'home', label: 'Imóvel' },
  { value: 'car', label: 'Veículo' },
  { value: 'graduation', label: 'Educação' },
  { value: 'gift', label: 'Presente' },
  { value: 'target', label: 'Objetivo' },
  { value: 'wallet', label: 'Dinheiro' },
]

export function SavingsIcon({ name, size = 18 }: { name?: string; size?: number }) {
  switch (name) {
    case 'plane':
      return <Plane size={size} />
    case 'home':
      return <House size={size} />
    case 'car':
      return <Car size={size} />
    case 'graduation':
      return <GraduationCap size={size} />
    case 'gift':
      return <Gift size={size} />
    case 'target':
      return <Target size={size} />
    case 'wallet':
      return <Wallet size={size} />
    case 'shield':
    default:
      return <ShieldCheck size={size} />
  }
}
