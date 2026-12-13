import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Minus, Plus, BookOpen, CheckCircle, AlertCircle, Check, ExternalLink } from 'lucide-react'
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
  const [localChapter, setLocalChapter] = useState(Number(currentChapter) || 0)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    setLocalChapter(Number(currentChapter) || 0)
  }, [currentChapter])

  const handleIncrement = () => {
    if (localChapter < totalChapters) {
      const next = Math.min(totalChapters, localChapter + 1)
      setLocalChapter(next)
      onUpdate?.(next)
    }
  }

  const handleDecrement = () => {
    if (localChapter > 0) {
      const next = Math.max(0, localChapter - 1)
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
  const isCompleted = status === 'COMPLETADO' || (totalChapters > 0 && localChapter >= totalChapters)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-bl-ink">
            Cap. {localChapter} / {totalChapters || '?'}
          </span>
          {newChaptersCount > 0 && (
            <span className="px-2 py-0.5 bg-bl-action/15 text-[var(--favorite-ink)] rounded-full text-[11px] font-medium">
              +{newChaptersCount} nuevos
            </span>
          )}
          <span className="text-[11px] font-semibold text-bl-muted ml-2">RELEASING</span>
        </div>
      </div>

      <div className="h-2 bg-bl-wash rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          data-reading-state={status || "LEYENDO"}
          className="state-fill h-full rounded-full transition-all duration-500"
        />
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDecrement}
          disabled={localChapter <= 0 || isLoading}
          aria-label="Capítulo anterior"
          className="w-8 h-8 rounded-full bg-bl-surface border border-bl-line text-bl-ink"
        >
          <Minus className="w-4 h-4" />
        </Button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  max={totalChapters || undefined}
                  value={localChapter}
                  onChange={(event) => setLocalChapter(Math.max(0, Number(event.target.value) || 0))}
                  onKeyDown={(event) => event.key === 'Enter' && handleManualSubmit()}
                  className="w-16 rounded-lg border border-bl-line bg-bl-surface px-2 py-1 text-center text-sm font-bold text-bl-ink focus:outline-none focus:ring-2 focus:ring-bl-primary"
                  aria-label="Número de capítulo"
                  autoFocus
                />
                <Button variant="primary" size="sm" onClick={handleManualSubmit} disabled={isLoading} aria-label="Guardar capítulo" className="w-8 h-8 rounded-full bg-bl-action">
                  <Check className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <button
                type="button"
                className="min-w-8 rounded-full px-3 py-1 text-sm font-bold text-bl-ink bg-bl-canvas hover:bg-bl-wash"
                onClick={() => setIsEditing(true)}
                aria-label="Editar número de capítulo"
              >
                {localChapter}
              </button>
            )}
          </div>
          {totalChapters && localChapter > 0 && (
            <span className="text-[10px] text-bl-muted mt-1">{Math.round(progress)}% completado</span>
          )}
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleIncrement}
          disabled={localChapter >= totalChapters || isLoading}
          aria-label="Siguiente capítulo"
          className="w-8 h-8 rounded-full bg-bl-action hover:bg-bl-action-hover text-white"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {isCompleted && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-3 bg-[var(--completed-bg)] rounded-xl text-[var(--completed-ink)] text-sm"
        >
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>¡Completado! {status === 'RELECTURA' ? 'Iniciando relectura...' : '¿Quieres marcarlo como relectura?'}</span>
        </motion.div>
      )}
    </div>
  )
}

export function ChapterList({ chapters = [], currentChapter, onChapterClick, onToggleRead, checkedReads = new Set(), manhwaId }) {
  const [expanded, setExpanded] = useState(false)
  const displayChapters = expanded ? chapters : chapters.slice(-10)
  const hasMore = chapters.length > 10
  const getKey = (ch) => ch.mangadex_chapter_id || String(ch.id)

  return (
    <div className="space-y-2 mt-4">
      <AnimatePresence mode="popLayout">
        {displayChapters.map((chapter, index) => {
          const key = getKey(chapter)
          const isProgressRead = Number(chapter.chapter_number) <= Number(currentChapter)
          const isChecked = checkedReads.has(key)
          const isRead = isProgressRead || isChecked
          const formattedNum = Number(chapter.chapter_number).toFixed(2)
          const chapterLabel = (
            <>
              <span className="w-9 shrink-0 text-center text-sm font-bold">
                {isRead ? <CheckCircle className="mx-auto h-4 w-4" /> : formattedNum}
              </span>
              <span className="truncate font-semibold text-sm">Cap. {formattedNum} · Leer</span>
            </>
          )
          return (
          <motion.div
            key={chapter.id || chapter.mangadex_chapter_id || index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ delay: index * 0.03 }}
            className={cn(
              'w-full flex items-center justify-between p-3 rounded-xl border transition-all duration-200 text-left',
              isRead
                ? 'bg-[var(--completed-bg)] border-bl-line hover:bg-bl-wash'
                : 'bg-bl-surface border-bl-line hover:border-bl-line'
            )}
          >
            {chapter.external_source === 'catharsis' && chapter.external_url ? (
              <a
                href={chapter.external_url}
                target="_blank"
                rel="noreferrer"
                className="flex min-w-0 flex-1 items-center gap-3 text-left text-bl-ink"
                aria-label={`Abrir capítulo ${chapter.chapter_number} en Catharsis`}
              >
                {isRead && <CheckCircle aria-hidden="true" className="h-4 w-4 shrink-0" />}
                <span className="flex-1 truncate text-sm font-semibold">{chapter.title || `Capítulo ${chapter.chapter_number}`}</span>
                <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0 text-bl-muted" />
              </a>
            ) : chapter.external_url ? (
              <button type="button" onClick={() => onChapterClick?.(chapter)} className="flex items-center gap-3 min-w-0 flex-1 text-left">
                {chapterLabel}
              </button>
            ) : <button onClick={() => onChapterClick?.(chapter)} className="flex items-center gap-3 min-w-0 flex-1 text-left">
              <span className={cn(
                'w-9 h-9 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0',
                isRead
                  ? 'bg-[var(--completed-bg)] text-[var(--completed-ink)]'
                  : 'bg-bl-wash text-bl-ink'
              )}>
                {isRead ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  formattedNum
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-bl-ink truncate">
                  Cap. {formattedNum} <span className="font-normal text-bl-muted">: {chapter.title || 'Sin título'}</span>
                </p>
                <p className="text-[11px] text-bl-muted">
                  {chapter.publish_date ? new Date(chapter.publish_date).toLocaleDateString('es-ES') : '—'}
                </p>
              </div>
            </button>}
            {onToggleRead && <button
              onClick={(e) => { e.stopPropagation(); onToggleRead?.(chapter) }}
              aria-label={isChecked ? 'Marcar como no leído' : 'Marcar como leído'}
              title={isChecked ? 'Quitar marca' : 'Marcar como leído (no afecta progreso)'}
              className={cn('ml-2 w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors border',
                isChecked ? 'bg-[var(--completed-bg)] text-[var(--completed-ink)] border-current' : isProgressRead ? 'bg-[var(--completed-bg)] text-[var(--completed-ink)] border-bl-line' : 'bg-bl-surface text-bl-muted border-bl-line hover:border-bl-action/40')}
            >
              <Check className="w-4 h-4" />
            </button>}
          </motion.div>
        )})}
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
        <div className="text-center py-8 text-bl-muted">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No hay capítulos disponibles aún</p>
        </div>
      )}
    </div>
  )
}
