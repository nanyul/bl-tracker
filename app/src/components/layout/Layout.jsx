import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar' 
import { Footer } from './Footer'
import { useAuth } from '../../context/AuthContext'
import { motion } from 'framer-motion'
import { cn } from '../../utils/helpers'

const authSparkles = Array.from({ length: 24 }, (_, index) => ({
  symbol: index % 4 === 0 ? '✧' : '✦',
  left: `${((index * 41) % 97) + 1}%`,
  fontSize: `${8 + ((index * 5) % 13)}px`,
  animationDuration: `${11 + ((index * 7) % 9)}s`,
  animationDelay: `-${(index * 3.7) % 19}s`,
}))

export function Layout() {
  const { isAuthenticated } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  // Cerrar drawer móvil al cambiar de ruta (fix menú pegado)
  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  // Lock body scroll cuando drawer abierto
  useEffect(() => {
    if (sidebarOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [sidebarOpen])

  return (
    <div className="flex min-h-screen bg-[#EEEFE8] dark:bg-gray-950">
      {isAuthenticated && (
        <>
          {/* Mobile sidebar overlay - CSS transition */}
          <div 
            data-open={sidebarOpen}
            className={cn(
              "fixed inset-0 z-40 bg-black/50 lg:hidden transition-opacity duration-200",
              sidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            )}
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          
          {/* Sidebar: always visible on desktop (lg+), drawer on mobile */}
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        </>
      )}

      {/* Navbar: only on mobile (hidden on lg+) */}
      <Navbar className="lg:hidden" onMenuClick={() => setSidebarOpen(true)} />
      
      <main className={cn("flex-1", isAuthenticated ? "lg:ml-64 pt-8" : "pt-16 lg:pt-20")}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="h-full"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}

export function AuthLayout() {
  const { pathname } = useLocation()
  const isLogin = pathname.includes('/login')
  const imageSrc = isLogin ? '/auth-login.webp' : '/auth-register.webp'
  return (
    <div className="relative isolate grid min-h-svh place-items-center bg-[#F5EFF5] px-4 py-6 dark:bg-[#16101C] sm:px-8 sm:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
        {authSparkles.map(({ symbol, ...style }, index) => (
          <span key={index} className="auth-sparkle text-[#AE70B2] even:text-[#C980A9] dark:text-[#EABAF1] dark:even:text-[#F5BBD8]" style={style}>
            {symbol}
          </span>
        ))}
      </div>
      <div className="relative grid w-full max-w-md overflow-hidden rounded-[28px] border border-[#E9DDE9] bg-white shadow-[0_20px_65px_rgba(70,34,76,0.13)] dark:border-[#38283D] dark:bg-gray-900 lg:max-w-5xl lg:grid-cols-[44%_56%]">
        <aside aria-hidden="true" className="relative hidden min-h-[34rem] overflow-hidden bg-[#EEE3F3] lg:block">
          <img
            src={imageSrc}
            alt=""
            className={cn('absolute inset-0 block h-full w-full object-cover', isLogin && 'scale-110')}
            loading="eager"
            decoding="async"
          />
        </aside>
        <main className="flex min-w-0 items-center justify-center px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-md [&_.label]:text-gray-700 dark:[&_.label]:text-gray-300"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
