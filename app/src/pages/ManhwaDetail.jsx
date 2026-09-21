import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Heart, BookOpen, Calendar, Star, Award, Tag, 
  ChevronRight, ChevronDown, X, CheckCircle, 
  Loader2, AlertCircle, Bell, Share2, RefreshCw
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardHeader } from '../components/ui/Card'
import { Badge, StatusBadge, GenreBadge } from '../components/ui/Badge'
import { ChapterProgress, ChapterList } from '../components/manhwa/ChapterProgress'
import { ChapterReader } from '../components/manhwa/ChapterReader'
import { Modal, ConfirmModal } from '../components/ui/Modal'
import { manhwaService, libraryService, chapterService } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { cn, formatDate, truncate, getStatusLabel } from '../utils/helpers'

export function ManhwaDetail() {
  const { id, anilist_id } = useParams()
  const { isAuthenticated } = useAuth()
  
  const [manhwa, setManhwa] = useState(null)
  const [chapters, setChapters] = useState([])
  const [libraryEntry, setLibraryEntry] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showConfirmRemove, setShowConfirmRemove] = useState(false)
  const [newChaptersCount, setNewChaptersCount] = useState(0)
  const [activeTab, setActiveTab] = useState('capítulos')
  const [readerChapter, setReaderChapter] = useState(null)

  useEffect(() => {
    loadManhwa()
  }, [id, anilist_id])

  const loadManhwa = async () => {
    setLoading(true)
    try {
      let manhwaRes;
      if (id) {
        try {
          manhwaRes = await manhwaService.getById(id)
        } catch (error) {
          if (error.response?.status !== 404) throw error
          manhwaRes = await manhwaService.getByAniListId(id)
        }
      } else if (anilist_id) {
        manhwaRes = await manhwaService.getByAniListId(anilist_id)
      } else {
        throw new Error('No ID provided')
      }
      
      const localId = manhwaRes.id;
      setManhwa(manhwaRes)
      
      const chaptersRes = await chapterService.getChapters(localId).catch(() => [])
      const loadedChapters = Array.isArray(chaptersRes) ? chaptersRes : (chaptersRes?.data || [])
      setChapters(loadedChapters)
      
      if (isAuthenticated) {
        try {
          const entryRes = await libraryService.getLibraryEntry(localId)
          setLibraryEntry(entryRes)
          if (entryRes) {
            const newChaps = loadedChapters.filter(c => c.chapter_number > (entryRes.current_chapter || 0))
            setNewChaptersCount(newChaps.length)
          }
        } catch {
          // Not in library
        }
      }
    } catch (error) {
      console.error('Error loading manhwa:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToLibrary = async (initialData = {}) => {
    if (!isAuthenticated) {
      return
    }
    setUpdating(true)
    try {
      const localId = manhwa.id;
      const res = await libraryService.addToLibrary({ manhwa_id: localId, ...initialData })
      setLibraryEntry(res)
      setShowAddModal(false)
    } catch (error) {
      console.error('Error adding to library:', error)
    } finally {
      setUpdating(false)
    }
  }

  const handleUpdateProgress = async (chapter) => {
    if (!libraryEntry) return
    try {
      const res = await libraryService.updateProgress(manhwa.id, chapter)
      setLibraryEntry(res.entry || res)
      const newChaps = chapters.filter(c => c.chapter_number > chapter)
      setNewChaptersCount(newChaps.length)
    } catch (error) {
      console.error('Error updating progress:', error)
    }
  }

  const handleToggleFavorite = async () => {
    if (!libraryEntry) return
    try {
      const res = await libraryService.toggleFavorite(manhwa.id)
      setLibraryEntry(res)
    } catch (error) {
      console.error('Error toggling favorite:', error)
    }
  }

  const handleUpdateStatus = async (status) => {
    if (!libraryEntry) return
    try {
      const res = await libraryService.updateLibraryEntry(manhwa.id, { status })
      setLibraryEntry(res.entry || res)
    } catch (error) {
      console.error('Error updating library status:', error)
    }
  }

  const handleRemoveFromLibrary = async () => {
    try {
      await libraryService.removeFromLibrary(manhwa.id)
      setLibraryEntry(null)
      setShowConfirmRemove(false)
    } catch (error) {
      console.error('Error removing from library:', error)
    }
  }

  const handleUpdateChapters = async () => {
    setUpdating(true)
    try {
      const res = await manhwaService.updateChapters(manhwa.id)
      setChapters(res.chapters || [])
      if (libraryEntry) {
        const newChaps = res.chapters.filter(c => c.chapter_number > (libraryEntry.current_chapter || 0))
        setNewChaptersCount(newChaps.length)
      }
    } catch (error) {
      console.error('Error updating chapters:', error)
    } finally {
      setUpdating(false)
    }
  }

  const handleOpenChapter = (chapter) => {
    if (chapter.mangadex_chapter_id) setReaderChapter(chapter)
  }

  const readerIndex = readerChapter ? chapters.findIndex(chapter => chapter.id === readerChapter.id || chapter.mangadex_chapter_id === readerChapter.mangadex_chapter_id) : -1
  const previousChapter = readerIndex > 0 ? chapters[readerIndex - 1] : null
  const nextChapter = readerIndex >= 0 && readerIndex < chapters.length - 1 ? chapters[readerIndex + 1] : null

  if (loading) {
    return (
      <div className="page-container">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="skeleton aspect-[2/3] w-full max-w-xs mx-auto lg:mx-0 rounded-2xl" />
          </div>
          <div className="lg:col-span-2 space-y-6">
            <div className="skeleton h-10 w-3/4" />
            <div className="skeleton h-6 w-1/2" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-2/3" />
            <div className="flex gap-2"><div className="skeleton h-8 w-24 rounded-xl" /><div className="skeleton h-8 w-24 rounded-xl" /></div>
            <div className="skeleton h-32 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (!manhwa) {
    return (
      <div className="page-container text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto text-bl-sand/50 mb-4" />
        <h2 className="font-display text-2xl font-semibold text-gray-900 mb-2">Obra no encontrada</h2>
        <p className="text-bl-sand mb-6">La obra que buscas no existe o ha sido eliminada.</p>
        <Button asChild variant="primary">
          <Link to="/search">Buscar otras obras</Link>
        </Button>
      </div>
    )
  }

  const {
    title,
    title_english,
    title_romaji,
    title_native,
    description,
    cover_image,
    banner_image,
    bannerImage,
    genres = [],
    tags = [],
    status: publicationStatus,
    average_score,
    mean_score,
    popularity,
    favourites,
    chapters: totalChapters,
    volumes,
    start_date,
    end_date,
    season,
    season_year,
    format,
    source,
    updated_at,
    country_of_origin,
    is_licensed,
    is_adult,
    next_airing_episode,
  } = manhwa

  const displayTitle = title_english || title_romaji || title || 'Sin título'
  const coverImage = cover_image || banner_image || bannerImage

  const statusColors = {
    RELEASING: 'bg-bl-sage/10 text-bl-sageDark border-bl-sage/30',
    FINISHED: 'bg-bl-rose/10 text-bl-roseDark border-bl-rose/30',
    HIATUS: 'bg-bl-sand/20 text-bl-sandDark border-bl-sand/30',
    CANCELLED: 'bg-gray-100 text-gray-500 border-gray-200',
  }

  // Safely parse JSON arrays from API strings
  const parseJsonArray = (value) => {
    if (Array.isArray(value)) return value
    if (!value) return []
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  const parsedGenres = parseJsonArray(genres)
  const parsedTags = parseJsonArray(tags)

  const libraryStatusStyles = {
    LEYENDO: { icon: BookOpen, className: 'bg-bl-blue/20 text-bl-blueDark border-bl-blue/40' },
    PENDIENTE: { icon: Calendar, className: 'bg-bl-butter/50 text-amber-700 border-bl-butter/60' },
    COMPLETADO: { icon: CheckCircle, className: 'bg-bl-sage/20 text-bl-sageDark border-bl-sage/40' },
    PAUSADO: { icon: Bell, className: 'bg-bl-sand/20 text-bl-sandDark border-bl-sand/40' },
    ABANDONADO: { icon: X, className: 'bg-gray-100 text-gray-600 border-gray-200' },
    RELECTURA: { icon: RefreshCw, className: 'bg-bl-rose/20 text-bl-roseDark border-bl-rose/40' },
  }

  const currentLibraryStatus = libraryEntry?.status || 'PENDIENTE'
  const CurrentStatusIcon = libraryStatusStyles[currentLibraryStatus]?.icon || Calendar

  const formatGenres = () => parsedGenres.map(g => g.name || g).filter(Boolean)
  const formatTags = () => parsedTags.map(t => t.name || t).filter(Boolean).slice(0, 10)

  return (
    <div className="page-container pb-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        <div className="lg:col-span-4">
          <div className="sticky top-8">
            <div className="relative aspect-[3/4] rounded-[32px] overflow-hidden bg-gray-100 shadow-sm border border-gray-100">
              {coverImage ? (
                <img 
                  src={coverImage} 
                  alt={displayTitle}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <BookOpen className="w-20 h-20 opacity-50" />
                </div>
              )}
              {/* Overlay with Title like in mockup */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 pt-20">
                <h1 className="font-display text-4xl font-bold text-white uppercase tracking-wider">
                  {displayTitle}
                </h1>
              </div>
            </div>

            {isAuthenticated && !libraryEntry && (
              <Button 
                variant="primary" 
                className="w-full mt-6 py-4 rounded-2xl shadow-sm" 
                size="lg"
                onClick={() => setShowAddModal(true)}
              >
                Agregar a mi biblioteca
              </Button>
            )}

            {isAuthenticated && libraryEntry && (
              <div className="mt-6 rounded-2xl border border-bl-blue/30 bg-bl-blue/10 p-3 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-bl-sandDark">Mi estado</span>
                  <span className="text-xs text-bl-sand">Actualizado</span>
                </div>
                <div className="relative">
                  <CurrentStatusIcon className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-current" />
                  <select
                    value={currentLibraryStatus}
                    onChange={(event) => handleUpdateStatus(event.target.value)}
                    className={cn(
                      'w-full appearance-none rounded-xl border px-10 py-3 text-sm font-semibold outline-none transition-colors focus:ring-2 focus:ring-bl-blue/50',
                      libraryStatusStyles[currentLibraryStatus]?.className
                    )}
                    aria-label="Estado de la obra"
                  >
                    {Object.keys(libraryStatusStyles).map(status => (
                      <option key={status} value={status}>{getStatusLabel(status)}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl border-bl-pink text-bl-pink hover:bg-bl-pink/10"
                    onClick={() => setShowConfirmRemove(true)}
                  >
                    Quitar de biblioteca
                  </Button>
                  <Button
                    variant={libraryEntry.favorite ? 'primary' : 'outline'}
                    className={cn('w-12 rounded-xl', libraryEntry.favorite ? '' : 'border-bl-pink text-bl-pink')}
                    onClick={handleToggleFavorite}
                    aria-label={libraryEntry.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                  >
                    <Heart className={cn('h-5 w-5', libraryEntry.favorite && 'fill-current')} />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-8 lg:pl-4">
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <h1 className="font-display text-4xl font-bold text-gray-900">
                {displayTitle}
              </h1>
              {libraryEntry && (
                <Heart className={cn("w-6 h-6 text-bl-pink", libraryEntry.favorite && "fill-current")} />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-4">
              {formatGenres().slice(0, 3).map((genre) => (
                <Badge key={genre} className="bg-bl-blue/10 text-bl-blueDark px-3 py-1 text-sm rounded-full font-medium">{genre}</Badge>
              ))}
              {is_adult && (
                <Badge className="bg-bl-pink/20 text-bl-pinkDark px-3 py-1 text-sm rounded-full font-medium">Adulto</Badge>
              )}
            </div>

            <div className="flex items-center gap-4 text-sm mb-6">
              <div className="flex items-center gap-1.5 text-amber-500 font-medium bg-amber-50 px-3 py-1 rounded-full">
                <Star className="w-4 h-4 fill-current" />
                {average_score ? (average_score / 10).toFixed(1) : 'N/A'} 
                <span className="text-amber-600/70 ml-1">({popularity ? Math.round(popularity/1000) + 'k' : '0'})</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-500 bg-gray-50 px-3 py-1 rounded-full font-medium">
                <StatusBadge status={publicationStatus || 'RELEASING'} />
              </div>
            </div>

            <div className="mb-8">
              <h3 className="font-display text-xl font-bold text-gray-900 mb-3">Sinopsis</h3>
              <div className="text-gray-600 leading-relaxed text-sm/6 sm:text-base/7">
                {description ? description.replace(/<[^>]*>?/gm, '') : 'No hay sinopsis disponible.'}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 py-6 border-y border-gray-100 mb-8 text-center">
              <div>
                <p className="text-bl-textLight text-sm mb-1">Autor</p>
                <p className="font-medium text-gray-900">{parsedTags.find(t => t.category === 'Cast-Main')?.name || 'Desconocido'}</p>
              </div>
              <div>
                <p className="text-bl-textLight text-sm mb-1">Estado</p>
                <p className="font-medium text-gray-900">{getStatusLabel(publicationStatus)}</p>
              </div>
              <div>
                <p className="text-bl-textLight text-sm mb-1">Capítulos</p>
                <p className="font-medium text-gray-900">{totalChapters || '?'}</p>
              </div>
            </div>
          </div>

          <div>
            <div className="flex gap-8 mb-6 border-b border-gray-100">
              {['Capítulos', 'Géneros'].map(tab => (
                <button
                  key={tab}
                  className={cn(
                    "pb-3 text-sm font-medium transition-colors relative",
                    activeTab === tab.toLowerCase() ? "text-bl-blue" : "text-gray-400 hover:text-gray-600"
                  )}
                  onClick={() => setActiveTab(tab.toLowerCase())}
                >
                  {tab}
                  {activeTab === tab.toLowerCase() && (
                    <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-bl-blue" />
                  )}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'capítulos' && (
                <motion.div
                  key="capítulos"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  {libraryEntry ? (
                    <>
                      <ChapterProgress
                        currentChapter={libraryEntry.current_chapter || 0}
                        totalChapters={totalChapters || chapters.length}
                        status={libraryEntry.status}
                        newChaptersCount={newChaptersCount}
                        onUpdate={handleUpdateProgress}
                        isLoading={updating}
                        manhwaId={id}
                      />
                      <ChapterList
                        chapters={chapters}
                        currentChapter={libraryEntry.current_chapter || 0}
                        onChapterClick={handleOpenChapter}
                        manhwaId={id}
                      />
                      <div className="mt-4 flex gap-2">
                        <Button variant="outline" onClick={handleUpdateChapters} isLoading={updating}>
                          <RefreshCw className="w-4 h-4 mr-1" />
                          Buscar nuevos capítulos
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 bg-gray-50 rounded-[24px]">
                      <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                      <p className="text-gray-500 mb-4 font-medium">Agrega esta obra a tu biblioteca para llevar el progreso.</p>
                      {isAuthenticated ? (
                        <Button variant="primary" onClick={() => setShowAddModal(true)}>
                          Añadir a mi biblioteca
                        </Button>
                      ) : (
                        <Button variant="primary" asChild>
                          <Link to="/login" state={{ from: { pathname: `/manhwa/${id}` } }}>
                            Iniciar sesión para añadir
                          </Link>
                        </Button>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'géneros' && (
                <motion.div
                  key="géneros"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-display font-semibold text-gray-900 mb-3">Géneros</h3>
                      <div className="flex flex-wrap gap-2">
                        {formatGenres().map(genre => (
                          <Badge key={genre} className="bg-bl-blue/10 text-bl-blueDark px-3 py-1 text-sm rounded-full">{genre}</Badge>
                        ))}
                        {formatGenres().length === 0 && <p className="text-gray-500 text-sm">No hay géneros especificados.</p>}
                      </div>
                    </div>
                    
                    {formatTags().length > 0 && (
                      <div>
                        <h3 className="font-display font-semibold text-gray-900 mb-3">Etiquetas</h3>
                        <div className="flex flex-wrap gap-2">
                          {formatTags().map(tag => (
                            <Badge key={tag} className="bg-bl-pink/10 text-bl-pinkDark px-3 py-1 text-sm rounded-full border border-bl-pink/20">{tag}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Añadir a mi biblioteca" size="md">
        <div className="p-6 space-y-6">
          <p className="text-gray-600">¿Cómo quieres empezar esta obra?</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {['LEYENDO', 'PENDIENTE', 'COMPLETADO', 'PAUSADO', 'ABANDONADO', 'RELECTURA'].map(status => (
              <Button
                key={status}
                variant={status === 'LEYENDO' ? 'primary' : 'outline'}
                className="h-24 flex flex-col items-center justify-center gap-2"
                onClick={() => handleAddToLibrary({
                  status,
                  current_chapter: status === 'LEYENDO' ? 1 : status === 'COMPLETADO' ? (totalChapters || 0) : 0,
                })}
                disabled={updating}
              >
                <StatusBadge status={status} className="text-base" />
              </Button>
            ))}
          </div>
          <Button
            variant="rose"
            className="w-full h-16 justify-center"
            onClick={() => handleAddToLibrary({ status: 'PENDIENTE', current_chapter: 0, favorite: true })}
            disabled={updating}
          >
            <Heart className="w-5 h-5" />
            Añadir a favoritos
          </Button>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={showConfirmRemove}
        onClose={() => setShowConfirmRemove(false)}
        onConfirm={handleRemoveFromLibrary}
        title="Eliminar de biblioteca"
        message="¿Estás seguro de que quieres eliminar esta obra de tu biblioteca? Se perderá tu progreso y notas."
        confirmText="Eliminar"
        variant="danger"
      />

      {readerChapter && (
        <ChapterReader
          chapter={readerChapter}
          onClose={() => setReaderChapter(null)}
          onPrevious={previousChapter ? () => setReaderChapter(previousChapter) : undefined}
          onNext={nextChapter ? () => setReaderChapter(nextChapter) : undefined}
        />
      )}
    </div>
  )
}