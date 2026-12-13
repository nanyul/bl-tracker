import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, BookOpen, CheckCircle, Clock, Heart, Pause, RotateCcw, TrendingUp } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { libraryService } from '../services/api'

const statusRows = [
  { key: 'reading', label: 'Leyendo', icon: BookOpen, status: 'LEYENDO'},
  { key: 'pending', label: 'Pendientes', icon: Clock, status: 'PENDIENTE'},
  { key: 'completed', label: 'Completados', icon: CheckCircle, status: 'COMPLETADO'},
  { key: 'paused', label: 'Pausados', icon: Pause, status: 'PAUSADO'},
  { key: 'dropped', label: 'Abandonados', icon: BarChart3, status: 'ABANDONADO'},
  { key: 'rereading', label: 'Relectura', icon: RotateCcw, status: 'RELECTURA'},
]

export function Stats() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadStats = async () => {
      try {
        setStats(await libraryService.getStats())
      } catch (error) {
        console.error('Error loading statistics:', error)
        setStats({})
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  const total = Number(stats?.total || 0)
  const progress = total ? Math.round((Number(stats?.completed || 0) / total) * 100) : 0

  if (loading) {
    return <div className="page-container"><div className="skeleton h-10 w-64 mb-8" /><div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><div className="skeleton h-32" /><div className="skeleton h-32" /><div className="skeleton h-32" /><div className="skeleton h-32" /></div></div>
  }

  return (
    <div className="page-container pb-16">
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-bl-secondary/20 text-bl-primary-ink">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-bl-ink">Estadísticas</h1>
            <p className="text-sm text-bl-muted">Una vista rápida de tu biblioteca.</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Obras en total" value={total} icon={BookOpen} />
        <StatCard label="Completadas" value={stats?.completed || 0} icon={CheckCircle} status="COMPLETADO" />
        <StatCard label="Leyendo" value={stats?.reading || 0} icon={TrendingUp} status="LEYENDO" />
        <StatCard label="Favoritos" value={stats?.favorites || 0} icon={Heart} status="FAVORITO" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-bl-ink">Distribución de tu biblioteca</h2>
              <p className="text-sm text-bl-muted mt-1">Estado actual de tus obras</p>
            </div>
            <span className="text-2xl font-display font-bold text-bl-ink">{total}</span>
          </div>
          <div className="space-y-4">
            {statusRows.map(({ key, label, icon: Icon, status }) => {
              const value = Number(stats?.[key] || 0)
              const width = total ? Math.max(value ? 4 : 0, (value / total) * 100) : 0
              return (
                <div key={key} data-reading-state={status}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="state-text flex items-center gap-2 font-medium"><Icon className="h-4 w-4" />{label}</span>
                    <span className="text-bl-muted">{value}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-bl-wash overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${width}%`}} transition={{ duration: 0.6 }} className="state-fill h-full rounded-full" />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="lg:col-span-2 p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-bl-ink">Progreso general</h2>
            <p className="text-sm text-bl-muted mt-1">Obras que ya terminaste</p>
          </div>
          <div className="flex items-center justify-center py-8">
            <div data-reading-state="COMPLETADO" className="relative flex h-44 w-44 items-center justify-center rounded-full" style={{ background: `conic-gradient(var(--state-mark) ${progress}%, rgb(var(--bl-wash)) ${progress}% 100%)`}}>
              <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-bl-surface">
                <span className="font-display text-4xl font-bold text-bl-ink">{progress}%</span>
                <span className="text-xs text-bl-muted">completado</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-bl-line/20 pt-4 text-sm">
            <span className="text-bl-muted">Completadas</span>
            <span className="font-semibold text-[var(--completed-ink)]">{stats?.completed || 0} obras</span>
          </div>
        </Card>
      </div>
    </div>
  )
}

function StatCard({ label, value, icon: Icon, status }) {
  return (
    <Card data-reading-state={status} className={status ? "state-tone p-5" : "p-5"}>
      <Icon className="h-6 w-6 mb-5" />
      <p className="text-sm font-medium">{label}</p>
      <p className="font-display text-3xl font-bold text-bl-ink mt-1">{value}</p>
    </Card>
  )
}
