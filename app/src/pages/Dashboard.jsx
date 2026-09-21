import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Heart, Clock, TrendingUp, Plus, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { ManhwaCard } from '../components/manhwa/ManhwaCard'
import { ChapterProgress } from '../components/manhwa/ChapterProgress'
import { libraryService, chapterService } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { cn, formatRelativeTime } from '../utils/helpers'
import { DashboardStatsSkeleton } from '../components/ui/Skeleton'

export function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [continueReading, setContinueReading] = useState([])
  const [newChapters, setNewChapters] = useState([])
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      const [statsRes, libraryRes, chaptersRes] = await Promise.all([
        libraryService.getStats(),
        libraryService.getMyLibrary({ status: 'LEYENDO', limit: 4 }),
        chapterService.getNewChapters(),
      ])
      
      setStats(statsRes)
      setContinueReading(libraryRes.data || [])
      
      const favRes = await libraryService.getMyLibrary({ favorite: true, limit: 4 })
      setFavorites(favRes.data || [])
      
      setNewChapters(chaptersRes || [])
    } catch (error) {
      console.error('Error loading dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Leyendo', value: stats?.reading || 0, icon: BookOpen, color: 'text-bl-blue', bg: 'bg-bl-blue/20' },
    { label: 'Completados', value: stats?.completed || 0, icon: CheckCircle, color: 'text-bl-pink', bg: 'bg-bl-pink/20' },
    { label: 'Pendientes', value: stats?.pending || 0, icon: Clock, color: 'text-bl-green', bg: 'bg-bl-green/20' },
    { label: 'Favoritos', value: stats?.favorites || 0, icon: Heart, color: 'text-bl-peach', bg: 'bg-bl-peach/40' },
  ]

  if (loading) {
    return (
      <div className="page-container animate-in">
        <DashboardStatsSkeleton />
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6"><DashboardStatsSkeleton /></Card>
          <Card className="p-6"><DashboardStatsSkeleton /></Card>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container animate-in pb-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="font-display text-4xl font-bold text-gray-900">
          ¡Hola, {user?.name?.split(' ')[0] || 'lector'}! 👋
        </h1>
        <p className="text-bl-textLight mt-1">Aquí tienes un resumen de tu biblioteca.</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10"
      >
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
          >
            <Card className="p-6 text-center shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4', stat.bg)}>
                <stat.icon className={cn('w-7 h-7', stat.color)} />
              </div>
              <p className="text-sm font-medium text-gray-500">{stat.label}</p>
              <p className="font-display text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* Actualizaciones (Nuevos Capítulos) */}
        <motion.section
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-6 rounded-[24px] shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
            <h2 className="font-display text-xl font-bold text-gray-900">
              Actualizaciones
            </h2>
            {newChapters.length > 0 && (
              <Button variant="ghost" size="sm" asChild className="text-bl-blue">
                <a href="/notifications" className="text-sm">Ver todas +</a>
              </Button>
            )}
          </div>
          
          {newChapters.length > 0 ? (
            <div className="space-y-4">
              {newChapters.slice(0, 4).map((item, index) => (
                <div key={item.manhwa_id} className="flex items-center gap-4">
                  {(item.manhwa || item).cover_image ? (
                    <img src={(item.manhwa || item).cover_image} alt="cover" className="w-12 h-16 object-cover rounded-xl shadow-sm" />
                  ) : (
                    <div className="w-12 h-16 bg-gray-100 rounded-xl flex items-center justify-center"><BookOpen className="w-5 h-5 text-gray-400"/></div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">{(item.manhwa || item).title_english || (item.manhwa || item).title_romaji || (item.manhwa || item).title}</h3>
                    <p className="text-sm text-bl-blue font-medium mt-0.5">
                      +{item.new_chapters_count} capítulo{item.new_chapters_count > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-sm">No hay actualizaciones recientes</div>
          )}
        </motion.section>

        {/* Continuar leyendo */}
        <motion.section
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white p-6 rounded-[24px] shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
            <h2 className="font-display text-xl font-bold text-gray-900">
              Continuar leyendo
            </h2>
            {continueReading.length > 0 && (
              <Button variant="ghost" size="sm" asChild className="text-bl-blue">
                <a href="/library?status=LEYENDO" className="text-sm">Ver todas +</a>
              </Button>
            )}
          </div>

          {continueReading.length > 0 ? (
            <div className="space-y-5">
              {continueReading.slice(0, 4).map((entry, index) => {
                const manhwa = entry.manhwa || entry
                const total = manhwa.chapters || 100
                const current = entry.current_chapter || 0
                const percent = Math.min(100, Math.round((current / total) * 100))
                
                return (
                  <div key={entry.manhwa_id} className="flex items-center gap-4">
                    {manhwa.cover_image ? (
                      <img src={manhwa.cover_image} alt="cover" className="w-12 h-16 object-cover rounded-xl shadow-sm" />
                    ) : (
                      <div className="w-12 h-16 bg-gray-100 rounded-xl flex items-center justify-center"><BookOpen className="w-5 h-5 text-gray-400"/></div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">{manhwa.title_english || manhwa.title_romaji || manhwa.title}</h3>
                      <div className="flex items-center justify-between mt-1 mb-1.5">
                        <span className="text-xs text-gray-500 font-medium">Cap. {current} / {manhwa.chapters || '?'}</span>
                        <span className="text-xs text-bl-blue font-bold">{percent}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-bl-blue rounded-full" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-sm">No estás leyendo nada actualmente</div>
          )}
        </motion.section>
      </div>
      
      {continueReading.length === 0 && newChapters.length === 0 && favorites.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16"
        >
          <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="font-display text-xl font-semibold text-gray-900 mb-2">Tu biblioteca está vacía</h3>
          <p className="text-gray-500 mb-6">Empieza a buscar y agregar manhwas a tu biblioteca</p>
          <Button asChild variant="primary" size="lg">
            <a href="/search">Buscar tu primer manhwa</a>
          </Button>
        </motion.div>
      )}
    </div>
  )
}