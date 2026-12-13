import { useEffect, useState } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react'
import { chapterService, lectorMangasService, raventardService, zonaTmoService } from '../../services/api'
import { Button } from '../ui/Button'

const MERCENARIO_CHAPTER_280 = 'https://manga-oni.com/lector/mercenary-enrollment/758547/cascada/'

export function ChapterReader({ chapter, onClose, onPrevious, onNext, onMarkAsRead }) {
  const [pages, setPages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [failedPages, setFailedPages] = useState(() => new Set())
  const [attempt, setAttempt] = useState(0)
  const [useAlternative, setUseAlternative] = useState(false)
  const allPagesFailed = pages.length > 0 && failedPages.size === pages.length
  const isRaventard = chapter.external_source === 'raventard'
  const isLectorMangas = chapter.external_source === 'lector-mangas'
  const sourceName = useAlternative ? 'MangaOni' : isRaventard ? 'Raventard'
    : isLectorMangas ? 'Lector Mangas' : chapter.external_url ? 'ZonaTMO' : 'MangaDex'
  const showAlternative = isRaventard && chapter.external_id === '280' && (error || failedPages.size > 0)

  useEffect(() => {
    let active = true
    const loadPages = async () => {
      setLoading(true)
      setPages([])
      setFailedPages(new Set())
      setError('')
      try {
        if (chapter.external_url) {
          let response
          if (useAlternative) {
            response = await raventardService.getAlternativePages()
          } else if (isRaventard) {
            response = await raventardService.getPages(chapter.external_id)
          } else if (isLectorMangas) {
            response = await lectorMangasService.getPages(chapter.external_slug, chapter.external_id)
          } else {
            response = await zonaTmoService.getPages(new URL(chapter.external_url).pathname.split('/').filter(Boolean).at(-1))
          }
          if (active) setPages(response.pages)
          return
        }
        // chapter.manhwa_id puede venir como manhwa_id o id según origen
        const manhwaId = chapter.manhwa_id || chapter.manhwaId
        if (!manhwaId) {
          throw new Error('Manhwa ID no disponible para este capítulo')
        }
        const response = await chapterService.getPages(manhwaId, chapter.mangadex_chapter_id)
        const hash = response?.hash
        const filenames = response?.data || response?.pages || []
        // Usar proxy para evitar CORS/hotlink de MangaDex
        const imagePages = hash
          ? filenames.map(filename => chapterService.getImageProxyUrl(`data/${hash}/${filename}`))
          : []
        if (active) setPages(imagePages)
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || 'No se pudieron cargar las páginas.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPages()
    return () => { active = false }
  }, [chapter, attempt, useAlternative, isLectorMangas, isRaventard])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bl-canvas text-bl-ink">
      <header className="flex shrink-0 items-center justify-between border-b border-bl-line bg-bl-raised px-4 py-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-bl-muted">{sourceName}</p>
          <h2 className="font-display text-lg font-semibold">Capítulo {chapter.chapter_number}</h2>
        </div>
        <button onClick={onClose} className="rounded-xl p-2 text-bl-muted hover:bg-bl-wash hover:text-bl-ink" aria-label="Cerrar lector">
          <X className="h-5 w-5" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto">
        {loading && <div className="flex min-h-64 items-center justify-center gap-3 text-bl-muted"><Loader2 className="h-6 w-6 animate-spin" />Cargando páginas...</div>}
        {!loading && error && <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center text-bl-muted"><AlertCircle className="h-10 w-10 text-bl-primary-ink" /><p>{error}</p></div>}
        {!loading && !error && pages.length === 0 && <div className="py-20 text-center text-bl-muted">Este capítulo no tiene páginas disponibles.</div>}
        {!loading && !error && pages.length > 0 && (
          <div className="mx-auto w-full max-w-3xl">
            {failedPages.size > 0 && (
              <div className="space-y-3 p-5 text-center text-sm" role="status">
                <p>{allPagesFailed
                  ? `${sourceName} no pudo entregar las imágenes de este capítulo.`
                  : `Páginas que no cargaron: ${[...failedPages].sort((a, b) => a - b).map(index => index + 1).join(', ')}.`}</p>
                <Button variant="ghost" onClick={() => setAttempt(previous => previous + 1)}>Reintentar</Button>
              </div>
            )}
            {pages.map((page, index) => failedPages.has(index) ? null : (
              <img
                key={index}
                src={page}
                alt={`Página ${index + 1}`}
                className="block h-auto w-full"
                loading={index < 2 ? 'eager' : 'lazy'}
                referrerPolicy={chapter.external_url ? 'no-referrer' : undefined}
                onError={() => setFailedPages(previous => new Set(previous).add(index))}
              />
            ))}
            {onMarkAsRead && !allPagesFailed && (
              <div className="py-5 text-center">
                <Button variant="primary" onClick={onMarkAsRead}>Guardar progreso</Button>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="flex shrink-0 flex-wrap items-center justify-center gap-3 border-t border-bl-line bg-bl-raised px-4 py-3">
        {showAlternative && !useAlternative && (
          <Button variant="ghost" onClick={() => setUseAlternative(true)}>Cargar desde MangaOni</Button>
        )}
        {useAlternative && <Button variant="ghost" asChild>
          <a href={MERCENARIO_CHAPTER_280} target="_blank" rel="noreferrer" className="text-bl-ink">Abrir en MangaOni</a>
        </Button>}
        {chapter.external_url && <Button variant="ghost" asChild>
          <a href={chapter.external_url} target="_blank" rel="noreferrer" className="text-bl-ink">Abrir en {isRaventard ? 'Raventard' : sourceName}</a>
        </Button>}
        <Button variant="ghost" onClick={onPrevious} disabled={!onPrevious} className="text-bl-ink hover:bg-bl-wash hover:text-bl-ink"><ChevronLeft className="h-4 w-4" />Anterior</Button>
        <Button variant="ghost" onClick={onNext} disabled={!onNext} className="text-bl-ink hover:bg-bl-wash hover:text-bl-ink">Siguiente<ChevronRight className="h-4 w-4" /></Button>
      </footer>
    </div>
  )
}
