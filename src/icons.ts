import {
  Briefcase,
  Bus,
  CircleDot,
  Clapperboard,
  Gift,
  HeartPulse,
  Home,
  Laptop,
  ShoppingBag,
  Smartphone,
  Store,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react'

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Salary: Briefcase,
  Freelance: Laptop,
  Business: Store,
  Gift: Gift,
  'Other income': Wallet,
  Food: Utensils,
  Transport: Bus,
  Rent: Home,
  'Data & Airtime': Smartphone,
  Utilities: Zap,
  Shopping: ShoppingBag,
  Health: HeartPulse,
  Entertainment: Clapperboard,
  Other: CircleDot,
}

/** Flat fill colours, cycled for category bars. */
export const FILLS = ['bg-pink', 'bg-sun', 'bg-sky', 'bg-violet', 'bg-lime']
