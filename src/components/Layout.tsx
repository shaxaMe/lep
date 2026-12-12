import { NavLink, Outlet } from 'react-router-dom'
import { Zap, LayoutDashboard, Map, ClipboardList, Bug, Box } from 'lucide-react'
import { cn } from '@/utils/cn'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Главная' },
  { to: '/map', icon: Map, label: 'Карта' },
  { to: '/inspections', icon: ClipboardList, label: 'Инспекции' },
  { to: '/defects', icon: Bug, label: 'Дефекты' },
  { to: '/twin', icon: Box, label: '3D Twin' },
]

export default function Layout() {
  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <aside
        className="w-64 flex-shrink-0 flex flex-col border-r border-slate-700/50"
        style={{ backgroundColor: 'var(--bg-secondary)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-700/50">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
            <Zap size={18} className="text-white" />
          </div>
          <div>
            <div className="text-slate-100 font-semibold text-sm leading-tight">Мониторинг ЛЭП</div>
            <div className="text-blue-400 text-xs font-medium">UZINFOCOM</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
                  isActive
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-700/50">
          <div className="text-xs text-slate-500">УзИнфоком © 2026</div>
          <div className="text-xs text-slate-600 mt-0.5">12 дронов DJI Matrice 4T</div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
