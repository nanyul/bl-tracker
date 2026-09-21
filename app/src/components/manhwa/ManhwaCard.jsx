import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, BookOpen, Clock, Star } from 'lucide-react'
import { Card } from '../ui/Card'
import { Badge, StatusBadge } from '../ui/Badge'
import { manhwaService, libraryService } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { cn, formatDate, truncate, getStatusColor } from '../../utils/helpers'

/** Safely parse a value that may be a JSON string, array, or null into an array */
function parseJsonArray(value) {
  if (Array.isArray(value)) return value
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function ManhwaCard({ 
  manhwa = {}, 
  libraryEntry, 
  onFavoriteToggle, 
  onRemove, 
  variant = 'default',
  showActions = true 
}) {
  const { isAuthenticated } = useAuth()
  const [savedEntry, setSavedEntry] = useState(libraryEntry)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setSavedEntry(libraryEntry)
  }, [libraryEntry])

  const {
    id,
    anilist_id,
    title, 
    title_english, 
    title_romaji, 
    cover_image, 
    banner_image,
    description,
    genres,
    tags,
    status: publicationStatus,
    average_score,
    chapters,
    start_date,
    end_date,
  } = manhwa

  const parsedGenres = parseJsonArray(genres)
  const parsedTags = parseJsonArray(tags)

  // Search results use AniList IDs until the detail endpoint creates the local record.
  const linkPath = id ? `/manhwa/${id}` : `/manhwa/anilist/${anilist_id}`

  const displayTitle = title_english || title_romaji || title || 'Sin título'
  const coverImage = cover_image || banner_image

  const handleFavoriteClick = async (event) => {
    event.preventDefault()
    event.stopPropagation()

    if (!isAuthenticated || isSaving) return

    setIsSaving(true)
    try {
      if (savedEntry) {
        const updatedEntry = onFavoriteToggle
          ? await onFavoriteToggle(id)
          : await libraryService.toggleFavorite(savedEntry.manhwa_id)
        if (updatedEntry) setSavedEntry(updatedEntry)
        return
      }

      const localManhwa = id ? manhwa : await manhwaService.getByAniListId(anilist_id)
      const newEntry = await libraryService.addToLibrary({
        manhwa_id: localManhwa.id,
        status: 'PENDIENTE',
        favorite: true,
      })
      setSavedEntry(newEntry)
    } catch (error) {
      console.error('Error toggling favorite:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const statusColors = {
    RELEASING: 'bg-bl-sage/10 text-bl-sageDark',
    FINISHED: 'bg-bl-rose/10 text-bl-roseDark',
    HIATUS: 'bg-bl-sand/20 text-bl-sandDark',
    CANCELLED: 'bg-gray-100 text-gray-500',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Link to={linkPath} className="block h-full">
        <Card className="h-full flex flex-col group cursor-pointer bg-bl-blue/10 border-bl-blue/30 hover:bg-bl-blue/20 hover:shadow-elevated transition-shadow">
          <div className="relative aspect-[2/3] overflow-hidden bg-bl-sand/10">
          {coverImage ? (
            <img
              src={coverImage}
              alt={displayTitle}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-bl-sand">
              <BookOpen className="w-12 h-12 opacity-50" />
            </div>
          )}
          
          <div className="absolute top-3 left-3 flex gap-1.5">
            <StatusBadge status={libraryEntry?.status || 'PENDIENTE'} />
            {publicationStatus && (
              <Badge variant="default" className={statusColors[publicationStatus] || 'bg-bl-sand/20 text-bl-sandDark'}>
                {publicationStatus}
              </Badge>
            )}
          </div>

          <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
            {showActions && isAuthenticated && (
              <button
                onClick={handleFavoriteClick}
                disabled={isSaving}
                className={cn(
                  'p-2 rounded-full transition-all duration-200',
                  savedEntry?.favorite
                    ? 'bg-bl-rose/90 text-white'
                    : 'bg-white/90 text-bl-sand hover:bg-bl-rose/10 hover:text-bl-rose'
                )}
                aria-label={savedEntry?.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              >
                <Heart className={cn('w-5 h-5', savedEntry?.favorite && 'fill-current')} />
              </button>
            )}
            {showActions && onRemove && (
              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onRemove(id)
                }}
                className="p-2 rounded-full bg-white/90 text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                aria-label="Eliminar de biblioteca"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-display font-semibold text-gray-900 line-clamp-1 mb-1">
            {displayTitle}
          </h3>

          {title_english && title_romaji && title_english !== title_romaji && (
            <p className="text-sm text-bl-sand line-clamp-1 mb-2">
              {title_romaji}
            </p>
          )}

          {description && (
            <p className="text-sm text-gray-500 line-clamp-3 mb-3 flex-1">
              {truncate(description, 120)}
            </p>
          )}

          <div className="flex flex-wrap gap-1.5 mb-3">
            {parsedGenres.slice(0, 3).map((genre) => (
              <Badge key={genre.id || genre} variant="default" className="text-xs">
                {genre.name || genre}
              </Badge>
            ))}
            {parsedTags.slice(0, 2).map((tag) => (
              <Badge key={tag.id || tag} variant="rose" className="text-xs">
                {tag.name || tag}
              </Badge>
            ))}
            {(parsedGenres.length > 3 || parsedTags.length > 2) && (
              <Badge variant="default" className="text-xs text-bl-sand/60">
                +{Math.max(0, parsedGenres.length - 3) + Math.max(0, parsedTags.length - 2)}
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-bl-sand border-t border-bl-sand/20 pt-3">
            <div className="flex items-center gap-2">
              {chapters && (
                <span className="flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  {chapters} caps
                </span>
              )}
              {average_score && (
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-current text-bl-butter" />
                  {average_score / 10}
                </span>
              )}
            </div>
            {libraryEntry && libraryEntry.current_chapter && chapters && (
              <div className="text-right">
                <p className="font-medium text-bl-sage">
                  Cap. {libraryEntry.current_chapter} / {chapters}
                </p>
                <div className="w-24 h-1.5 bg-bl-sand/20 rounded-full overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-bl-sage rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (libraryEntry.current_chapter / chapters) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
      </Link>
    </motion.div>
  )
}

export function ManhwaCardHorizontal({ manhwa, libraryEntry, onFavoriteToggle, onRemove, showActions = true }) {
  const { 
    id, 
    title, 
    title_english, 
    title_romaji, 
    cover_image, 
    description,
    genres,
    tags,
    status: publicationStatus,
    average_score,
    chapters,
  } = manhwa

  const displayTitle = title_english || title_romaji || title || 'Sin título'

  const parsedGenres = parseJsonArray(genres)
  const parsedTags = parseJsonArray(tags)

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
    >
      <div className="card flex flex-row sm:flex-row overflow-hidden">
        <div className="relative w-full sm:w-32 shrink-0 aspect-[2/3] sm:aspect-auto">
          {cover_image ? (
            <img src={cover_image} alt={displayTitle} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-bl-sand/10 text-bl-sand">
              <BookOpen className="w-8 h-8" />
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col justify-between flex-1 min-w-0">
          <div>
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="font-display font-semibold text-gray-900 line-clamp-1 flex-1">
                {displayTitle}
              </h3>
              <StatusBadge status={libraryEntry?.status || 'PENDIENTE'} />
            </div>
            {title_english && title_romaji && title_english !== title_romaji && (
              <p className="text-sm text-bl-sand mb-2">{title_romaji}</p>
            )}
            {description && (
              <p className="text-sm text-gray-500 line-clamp-2 mb-3">{truncate(description, 100)}</p>
            )}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {parsedGenres.slice(0, 2).map((genre) => (
                <Badge key={genre.id || genre} variant="default" className="text-xs">
                  {genre.name || genre}
                </Badge>
              ))}
              {parsedTags.slice(0, 1).map((tag) => (
                <Badge key={tag.id || tag} variant="rose" className="text-xs">
                  {tag.name || tag}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-bl-sand/20">
            <div className="flex items-center gap-3 text-xs text-bl-sand">
              {chapters && <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" />{chapters} caps</span>}
              {average_score && <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-current text-bl-butter" />{average_score / 10}</span>}
            </div>
            {showActions && libraryEntry && (
              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onFavoriteToggle?.(id)
                }}
                className={cn(
                  'p-2 rounded-xl transition-colors',
                  libraryEntry.favorite
                    ? 'bg-bl-rose/10 text-bl-rose'
                    : 'text-bl-sand hover:bg-bl-sand/10'
                )}
              >
                <Heart className={cn('w-5 h-5', libraryEntry.favorite && 'fill-current')} />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}