import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Filter, Grid, List, Heart, Download, RefreshCw, ChevronDown } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardContent } from '../components/ui/Card'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { ManhwaCard } from '../components/manhwa/ManhwaCard'
import { SearchBar } from '../components/search/SearchBar'
import { SearchFilters } from '../components/search/SearchFilters'
import { libraryService, chapterService } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { cn, getStatusLabel, debounce } from '../utils/helpers'
import { LibraryListSkeleton } from '../components/ui/Skeleton'

const STATUSES = ['LEYENDO', 'PENDIENTE', 'COMPLETADO', 'PAUSADO', 'ABANDONADO', 'RELECTURA']

export function Library() {
  const { user } = useAuth()
  const [library, setLibrary] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    status: '',
    search: '',
    favorite: false,
    sort: 'updated_desc',
    page: 1,
    limit: 20,
  })
  const [showFilters, setShowFilters] = useState(false)
  const [layout, setLayout] = useState('grid')
  const [hasMore, setHasMore] = useState(true)
  const [totalCount, setTotalCount] = useState(0)

  const loadLibrary = async (reset = false) => {
    if (reset) {
      setLibrary([])
      setFilters(prev => ({ ...prev, page: 1 }))
    }
    setLoading(true)
    try {
      const res = await libraryService.getMyLibrary(filters)
      const items = Array.isArray(res) ? res : (res?.data || [])
      const pagination = Array.isArray(res) ? {} : (res?.pagination || {})
      if (reset || filters.page === 1) {
        setLibrary(items)
      } else {
        setLibrary(prev => [...prev, ...items])
      }
      setHasMore(pagination.has_more ?? pagination.hasMore ?? false)
      setTotalCount(pagination.total || 0)
    } catch (error) {
      console.error('Error loading library:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLibrary(true)
  }, [filters.status, filters.favorite, filters.sort])

  const debouncedSearch = useMemo(
    () => debounce((search) => {
      setFilters(prev => ({ ...prev, search, page: 1 }))
    }, 300),
    []
  )

  const handleSearch = (query) => {
    debouncedSearch(query)
  }

  const handleStatusFilter = (status) => {
    setFilters(prev => ({ ...prev, status: prev.status === status ? '' : status, page: 1 }))
  }

  const handleSortChange = (sort) => {
    setFilters(prev => ({ ...prev, sort, page: 1 }))
  }

  const handleToggleFavorite = async (manhwaId) => {
    try {
      await libraryService.toggleFavorite(manhwaId)
      setLibrary(prev => prev.map(entry => 
        entry.manhwa_id === manhwaId 
          ? { ...entry, favorite: !entry.favorite }
          : entry
      ))
    } catch (error) {
      console.error('Error toggling favorite:', error)
    }
  }

  const handleRemove = async (manhwaId) => {
    if (!window.confirm('¿Eliminar de tu biblioteca?')) return
    try {
      await libraryService.removeFromLibrary(manhwaId)
      setLibrary(prev => prev.filter(entry => entry.manhwa_id !== manhwaId))
    } catch (error) {
      console.error('Error removing from library:', error)
    }
  }

  const handleLoadMore = () => {
    setFilters(prev => ({ ...prev, page: prev.page + 1 }))
  }

  useEffect(() => {
    if (filters.page > 1) {
      loadLibrary()
    }
  }, [filters.page])

  const filteredLibrary = useMemo(() => {
    let result = library
    if (filters.search) {
      const q = filters.search.toLowerCase()
      result = result.filter(entry => 
        (entry.manhwa || entry).title?.toLowerCase().includes(q) ||
        (entry.manhwa || entry).title_english?.toLowerCase().includes(q) ||
        (entry.manhwa || entry).title_romaji?.toLowerCase().includes(q)
      )
    }
    return result
  }, [library, filters.search])

  const stats = useMemo(() => ({
    total: totalCount,
    reading: library.filter(e => e.status === 'LEYENDO').length,
    pending: library.filter(e => e.status === 'PENDIENTE').length,
    completed: library.filter(e => e.status === 'COMPLETADO').length,
    favorites: library.filter(e => e.favorite).length,
  }), [library, totalCount])

  return (
    <div className="page-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-gray-900">Mi Biblioteca</h1>
            <p className="text-bl-sand mt-1">
              {stats.total} obra{stats.total !== 1 ? 's' : ''} en total
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="w-4 h-4 mr-2" />
              Filtros
            </Button>
            <div className="flex items-center gap-1 bg-bl-sand/10 rounded-xl p-1">
              <Button 
                variant={layout === 'grid' ? 'primary' : 'ghost'} 
                size="sm" 
                onClick={() => setLayout('grid')}
                aria-label="Vista cuadrícula"
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button 
                variant={layout === 'list' ? 'primary' : 'ghost'} 
                size="sm" 
                onClick={() => setLayout('list')}
                aria-label="Vista lista"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <SearchBar 
          onSearch={handleSearch}
          placeholder="Filtrar mi biblioteca..."
          showFilters={false}
        />
      </motion.div>

      <SearchFilters
        filters={filters}
        onFiltersChange={setFilters}
        onClear={() => setFilters({ status: '', search: '', favorite: false, sort: 'updated_desc', page: 1, limit: 20 })}
        isOpen={showFilters}
        onToggle={() => setShowFilters(!showFilters)}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6 flex flex-wrap gap-2"
      >
        {STATUSES.map(status => (
          <Button
            key={status}
            variant={filters.status === status ? 'primary' : 'outline'}
            size="sm"
            onClick={() => handleStatusFilter(status)}
            className={cn(
              'relative',
              status === 'LEYENDO' && 'bg-bl-sage/10 border-bl-sage/30 text-bl-sageDark hover:bg-bl-sage/20',
              status === 'PENDIENTE' && 'bg-bl-butter/50 border-bl-butter/30 text-amber-700 hover:bg-bl-butter',
              status === 'COMPLETADO' && 'bg-bl-sage/10 border-bl-sage/30 text-bl-sageDark hover:bg-bl-sage/20',
              status === 'PAUSADO' && 'bg-bl-sand/20 border-bl-sand/30 text-bl-sandDark hover:bg-bl-sand/30',
              status === 'ABANDONADO' && 'bg-gray-100 border-gray-200 text-gray-500 hover:bg-gray-200',
              status === 'RELECTURA' && 'bg-bl-rose/10 border-bl-rose/30 text-bl-roseDark hover:bg-bl-rose/20',
            )}
          >
            {getStatusLabel(status)}
            <span className={cn(
              'ml-2 px-1.5 py-0.5 text-xs rounded-full',
              filters.status === status ? 'bg-white/30' : 'bg-black/10'
            )}>
              {stats[status.toLowerCase()] || 0}
            </span>
          </Button>
        ))}
        <Button
          variant={filters.favorite ? 'rose' : 'outline'}
          size="sm"
          onClick={() => setFilters(prev => ({ ...prev, favorite: !prev.favorite, page: 1 }))}
          className="flex items-center gap-1"
        >
          <Heart className={cn('w-4 h-4', filters.favorite && 'fill-current')} />
          Favoritos
          <span className={cn('ml-2 px-1.5 py-0.5 text-xs rounded-full', filters.favorite ? 'bg-white/30' : 'bg-black/10')}>
            {stats.favorites}
          </span>
        </Button>
      </motion.div>

      <AnimatePresence mode="popLayout">
        {loading && filteredLibrary.length === 0 ? (
          <LibraryListSkeleton count={6} />
        ) : filteredLibrary.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <Search className="w-16 h-16 mx-auto text-bl-sand/50 mb-4" />
            <h3 className="font-display text-xl font-semibold text-gray-900 mb-2">
              {filters.search ? 'No se encontraron resultados' : 'Tu biblioteca está vacía'}
            </h3>
            <p className="text-bl-sand mb-6">
              {filters.search 
                ? `No hay obras que coincidan con "${filters.search}"` 
                : 'Empieza a buscar y agregar manhwas a tu biblioteca'}
            </p>
            {!filters.search && (
              <Button asChild variant="primary" size="lg">
                <a href="/search">Buscar manhwas</a>
              </Button>
            )}
          </motion.div>
        ) : (
          <>
            {layout === 'grid' ? (
              <motion.div
                key="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
              >
                {filteredLibrary.map((entry, index) => (
                  <motion.div
                    key={entry.manhwa_id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <ManhwaCard
                      manhwa={entry.manhwa || entry}
                      libraryEntry={entry}
                      onFavoriteToggle={handleToggleFavorite}
                      onRemove={handleRemove}
                    />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {filteredLibrary.map((entry, index) => (
                  <motion.div
                    key={entry.manhwa_id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <ManhwaCard
                      manhwa={entry.manhwa || entry}
                      libraryEntry={entry}
                      variant="horizontal"
                      onFavoriteToggle={handleToggleFavorite}
                      onRemove={handleRemove}
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}

            {hasMore && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center mt-8"
              >
                <Button variant="outline" size="lg" onClick={handleLoadMore} disabled={loading}>
                  {loading ? 'Cargando...' : 'Cargar más'}
                </Button>
              </motion.div>
            )}
          </>
        )}
      </AnimatePresence>
    </div>
  )
}