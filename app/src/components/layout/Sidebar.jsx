import { Link, useLocation } from 'react-router-dom'
import { BookOpen, Search, Heart, BarChart2, Bell, User, LogOut, Home } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../utils/helpers'

export function Sidebar() {
  const { logout, isAuthenticated } = useAuth()
  const location = useLocation()

  const navLinks = [
    { path: '/', label: 'Inicio', icon: Home },
    { path: '/library', label: 'Mi biblioteca', icon: BookOpen },
    { path: '/search', label: 'Buscar', icon: Search },
    { path: '/favorites', label: 'Favoritos', icon: Heart },
    { path: '/stats', label: 'Estadísticas', icon: BarChart2 },
    { path: '/notifications', label: 'Notificaciones', icon: Bell },
    { path: '/settings', label: 'Mi perfil', icon: User },
  ]

  if (!isAuthenticated) return null

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-100 flex flex-col pt-8 pb-6 shadow-sm z-40 hidden lg:flex">
      <Link to="/" className="flex items-center gap-3 px-8 mb-10 text-2xl font-display font-bold text-gray-900">
        <BookOpen className="w-8 h-8 text-bl-pink" />
        BL Tracker
      </Link>

      <nav className="flex-1 px-4 space-y-1">
        {navLinks.map(({ path, label, icon: Icon }) => {
          const isActive = location.pathname === path || (path !== '/' && location.pathname.startsWith(path))
          return (
            <Link
              key={path}
              to={path}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-2xl text-[14px] font-medium transition-all duration-200',
                isActive
                  ? 'bg-bl-blue text-white shadow-sm'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <Icon className="w-5 h-5" />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="px-8 pt-4 border-t border-gray-100 mt-4">
        <button 
          onClick={logout} 
          className="flex items-center gap-3 text-[14px] font-medium text-gray-500 hover:text-red-500 transition-colors w-full"
        >
          <LogOut className="w-5 h-5" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}

