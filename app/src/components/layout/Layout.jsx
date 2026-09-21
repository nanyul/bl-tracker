import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar' 
import { Footer } from './Footer'
import { useAuth } from '../../context/AuthContext'
import { motion } from 'framer-motion'
import { cn } from '../../utils/helpers'

export function Layout() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="flex min-h-screen bg-bl-bg">
      {isAuthenticated && <Sidebar />}
      {!isAuthenticated && <Navbar />}
      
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
  return (
    <div className="min-h-screen bg-bl-bg flex">
      {/* Left side illustration - hidden on mobile */}
      <div className="hidden lg:flex w-1/2 bg-bl-pink/20 relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-shimmer opacity-20"></div>
        {/* Placeholder for the illustration "Better Together" */}
        <div className="z-10 text-center px-12">
          <h1 className="text-5xl font-display font-bold text-gray-800 mb-6 italic">Better<br/>Together</h1>
          {/* We will leave this for CSS/images, but for now just a nice soft background */}
          <div className="w-80 h-96 bg-white/40 rounded-[32px] backdrop-blur-sm shadow-xl border border-white/50 flex items-center justify-center">
            <span className="text-gray-400 text-sm">Ilustración</span>
          </div>
        </div>
      </div>

      {/* Right side form */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 relative">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md bg-white p-10 rounded-[32px] shadow-sm border border-gray-100"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}