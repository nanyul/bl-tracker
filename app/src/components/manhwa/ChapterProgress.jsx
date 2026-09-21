import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Minus, Plus, BookOpen, CheckCircle, AlertCircle, Check } from 'lucide-react'
import { Button } from '../ui/Button'
import { Badge, StatusBadge } from '../ui/Badge'
import { cn, getStatusLabel } from '../../utils/helpers'

export function ChapterProgress({ 
  currentChapter, 
  totalChapters, 
  status, 
  onUpdate, 
  isLoading,
  newChaptersCount = 0,
  manhwaId 
}) {
  const [localChapter, setLocalChapter] = useState(currentChapter)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    setLocalChapter(currentChapter)
  }, [currentChapter])

  const handleIncrement = () => {
    if (localChapter < totalChapters) {
      const next = localChapter + 1
      setLocalChapter(next)
      onUpdate?.(next)
    }
  }

  const handleDecrement = () => {
    if (localChapter > 0) {
      const next = localChapter - 1
      setLocalChapter(next)
      onUpdate?.(next)
    }
  }

  const handleManualSubmit = () => {
    const maxChapter = Number(totalChapters) || 0
    const next = Math.max(0, maxChapter > 0 ? Math.min(localChapter, maxChapter) : localChapter)
    setLocalChapter(next)
    setIsEditing(false)
    onUpdate?.(next)
  }

  const progress = totalChapters > 0 ? Math.min(100, (localChapter / totalChapters) * 100) : 0
  const isCompleted = status === 'COMPLETADO' || localChapter >= totalChapters

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={cn(
            'text-lg font-display font-semibold',
            isCompleted ? 'text-bl-sage' : 'text-gray-900'
          )}>
            Cap. {localChapter} / {totalChapters || '?'}
          </span>
          {newChaptersCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-1 px-2 py-0.5 bg-bl-rose/10 text-bl-roseDark rounded-full text-xs font-medium"
            >
              <AlertCircle className="w-3 h-3" />
              +{newChaptersCount} nuevo{newChaptersCount > 1 ? 's' : ''}
            </motion.span>
          )}
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="h-3 bg-bl-sand/20 rounded-full overflow-hidden relative">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            isCompleted ? 'bg-bl-sage' : 'bg-gradient-to-r from-bl-sage to-bl-sageDark'
          )}
        />
        {newChaptersCount > 0 && (
          <div 
            className="absolute top-0 right-0 h-full w-px bg-bl-rose animate-pulse"
            style={{ left: `${Math.min(100, ((currentChapter + newChaptersCount) / totalChapters) * 100)}%` }}
          />
        )}
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={handleDecrement}
          disabled={localChapter <= 0 || isLoading}
          aria-label="Capítulo anterior"
        >
          <Minus className="w-4 h-4" />
        </Button>

        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <input
                type="number"
                min="0"
                max={totalChapters || undefined}
                value={localChapter}
                onChange={(event) => setLocalChapter(Math.max(0, Number(event.target.value) || 0))}
                onKeyDown={(event) => event.key === 'Enter' && handleManualSubmit()}
                className="w-16 rounded-lg border border-bl-blue bg-white px-2 py-1 text-center text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-bl-blue"
                aria-label="Número de capítulo"
                autoFocus
              />
              <Button variant="primary" size="sm" onClick={handleManualSubmit} disabled={isLoading} aria-label="Guardar capítulo">
                <Check className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <button
              type="button"
              className="min-w-10 rounded-lg px-2 py-1 text-sm font-medium text-gray-700 hover:bg-bl-blue/10"
              onClick={() => setIsEditing(true)}
              aria-label="Editar número de capítulo"
            >
              {localChapter}
            </button>
          )}
        </div>

        <Button
          variant={isCompleted ? 'secondary' : 'primary'}
          size="sm"
          onClick={handleIncrement}
          disabled={localChapter >= totalChapters || isLoading}
          aria-label="Siguiente capítulo"
          className={cn(isCompleted && 'bg-bl-sage')}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {isCompleted && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-3 bg-bl-sage/10 rounded-xl text-bl-sageDark text-sm"
        >
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>¡Completado! {status === 'RELECTURA' ? 'Iniciando relectura...' : '¿Quieres marcarlo como relectura?'}</span>
        </motion.div>
      )}

      {totalChapters && localChapter > 0 && (
        <p className="text-xs text-bl-sand text-center">
          {Math.round(progress)}% completado
        </p>
      )}
    </div>
  )
}

export function ChapterList({ chapters = [], currentChapter, onChapterClick, manhwaId }) {
  const [expanded, setExpanded] = useState(false)
  const displayChapters = expanded ? chapters : chapters.slice(-10)
  const hasMore = chapters.length > 10

  return (
    <div className="space-y-2">
      <AnimatePresence mode="popLayout">
        {displayChapters.map((chapter, index) => (
          <motion.button
            key={chapter.id || chapter.mangadex_chapter_id || index}
            onClick={() => onChapterClick?.(chapter)}
            className={cn(
              'w-full flex items-center justify-between p-3 rounded-xl border transition-all duration-200 text-left',
              chapter.chapter_number <= currentChapter
                ? 'bg-bl-sage/5 border-bl-sage/30'
                : 'bg-white border-bl-sand/20 hover:bg-bl-sand/10 hover:border-bl-sage/30'
            )}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ delay: index * 0.03 }}
          >
            <div className="flex items-center gap-3">
              <span className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium',
                chapter.chapter_number <= currentChapter
                  ? 'bg-bl-sage text-white'
                  : 'bg-bl-sand/20 text-bl-sandDark'
              )}>
                {chapter.chapter_number <= currentChapter ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  chapter.chapter_number
                )}
              </span>
              <div>
                <p className="font-medium text-gray-900">
                  Cap. {chapter.chapter_number}
                  {chapter.title && <span className="text-bl-sand font-normal ml-2">: {chapter.title}</span>}
                </p>
                <p className="text-xs text-bl-sand">
                  {chapter.publish_date && new Date(chapter.publish_date).toLocaleDateString('es-ES')}
                </p>
              </div>
            </div>
            {chapter.chapter_number <= currentChapter && (
              <CheckCircle className="w-5 h-5 text-bl-sage" />
            )}
          </motion.button>
        ))}
      </AnimatePresence>

      {hasMore && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Mostrar menos' : `Ver ${chapters.length - 10} capítulos más`}
        </Button>
      )}

      {chapters.length === 0 && (
        <div className="text-center py-8 text-bl-sand">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No hay capítulos disponibles aún</p>
        </div>
      )}
    </div>
  )
}