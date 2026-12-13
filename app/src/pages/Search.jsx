import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search as SearchIcon, ChevronDown, Filter, Grid, Link2, Sparkles } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { SearchBar } from '../components/search/SearchBar'
import { NewcatharsisAdd } from '../components/search/NewcatharsisAdd'
import { SearchFilters } from '../components/search/SearchFilters'
import { SearchResults, SearchPageHeader } from '../components/search/SearchResults'
import { lectorMangasService, libraryService, manhwaService, zonaTmoService } from '../services/api'
import { SearchResultsSkeleton } from '../components/ui/Skeleton'
import { cn } from '../utils/helpers'

const searchSources = [
  { value: 'anilist', label: 'AniList' },
  { value: 'zonatmo', label: 'ZonaTMO' },
  { value: 'lector-mangas', label: 'Lector Mangas' },
  { value: 'newcatharsis', label: 'Catharsis' },
]

const isUrl = (value) => /^https?:\/\//i.test(value.trim())

export function Search() {
  const navigate = useNavigate()
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({
    genres: [],
    tags: [],
    status: '',
    sort: 'POPULARITY_DESC',
  })
  const [showFilters, setShowFilters] = useState(false)
  const [layout, setLayout] = useState('grid')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [notice, setNotice] = useState('')
  const [source, setSource] = useState('anilist')
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState('')
  const request = useRef(0)
  const appliedFilters = useRef(filters)

  const hasActiveFilters = (activeFilters) => (
    activeFilters.genres?.length || activeFilters.tags?.length || activeFilters.status
  )

  const search = async (searchQuery, reset = true, activeFilters = filters, activeSource = source) => {
    const requestId = ++request.current
    if (reset) appliedFilters.current = activeFilters
    setNotice('')
    if (!searchQuery.trim() && (activeSource !== 'anilist' || !hasActiveFilters(activeFilters))) {
      setResults([])
      setQuery('')
      setHasSearched(false)
      setLoading(false)
      setIsLoadingMore(false)
      return
    }
    
    setQuery(searchQuery)
    setHasSearched(true)
    
    if (reset) {
      setLoading(true)
      setIsLoadingMore(false)
      setResults([])
      setPage(1)
    } else {
      setIsLoadingMore(true)
    }

    try {
      const requestPage = reset ? 1 : page
      const catalogQuery = /^mercenario norte[ñn]o$/i.test(searchQuery.trim()) ? 'Teenage Mercenary' : searchQuery
      let res
      if (activeSource === 'lector-mangas') {
        res = isUrl(searchQuery)
          ? { data: [await lectorMangasService.importWork(searchQuery)] }
          : await lectorMangasService.search(searchQuery, requestPage)
      } else if (activeSource === 'zonatmo') {
        res = await zonaTmoService.search(searchQuery, requestPage)
      } else {
        res = await manhwaService.search(catalogQuery, requestPage, 20, activeFilters)
      }
      if (requestId !== request.current) return
      const data = res.data || []
      if (res.source === 'local') setNotice('AniList no está disponible. Se muestran las obras del catálogo local.')
      
      if (reset) {
        setResults(data)
      } else {
        setResults(prev => [...prev, ...data])
      }
      
      setHasMore(res.pagination?.has_next_page || false)
      setPage((reset ? 1 : page) + 1)
    } catch (error) {
      if (requestId !== request.current) return
      console.error('Error searching:', error)
      setHasMore(false)
      setNotice(error.response?.data?.message || 'No se pudo completar la búsqueda. Intenta de nuevo.')
    } finally {
      if (requestId === request.current) {
        setLoading(false)
        setIsLoadingMore(false)
      }
    }
  }

  const importZonaTmoLink = async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setImporting(true)
    setImportError('')
    try {
      const entry = await libraryService.addToLibrary({
        zonatmo_path: fields.get('url'),
        title: fields.get('title'),
      })
      navigate(`/manhwa/${entry.manhwa_id}`)
    } catch (error) {
      setImportError(error.response?.data?.message || 'No se pudo guardar la obra.')
    } finally {
      setImporting(false)
    }
  }

  const handleSearchSubmit = (searchQuery) => {
    search(searchQuery, true, filters)
  }

  const handleLoadMore = () => {
    search(query, false, appliedFilters.current)
  }

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters)
  }

  const handleApplyFilters = () => {
    search(query, true, filters)
  }

  const handleClearFilters = () => {
    setFilters({ genres: [], tags: [], status: '', sort: 'POPULARITY_DESC' })
    search(query, true, { genres: [], tags: [], status: '', sort: 'POPULARITY_DESC' })
  }

  return (
    <div className="page-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <SearchIcon className="w-6 h-6 text-[#8FBC93]" />
              Búsqueda de manhwas
            </h1>
            <p className="text-gray-400 dark:text-gray-500 text-sm mt-0.5">Encuentra tu próximo manga o manhwa favorito</p>
          </div>
          {source === 'anilist' && <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="rounded-xl bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700">
            <Filter className="w-4 h-4 mr-2" />
            Filtros
          </Button>}
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span id="search-source-label" className="text-sm font-semibold text-gray-600 dark:text-gray-300">
            Fuente
          </span>
          <div
            role="group"
            aria-labelledby="search-source-label"
            className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-[#DDE2D8] bg-white/80 p-1 shadow-sm dark:border-gray-700 dark:bg-gray-900"
          >
            {searchSources.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={source === value}
                className={cn(
                  'min-h-10 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54805C] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900',
                  source === value
                    ? 'bg-[#DCEBDC] text-[#24452D] dark:bg-[#294831] dark:text-[#E0F1E1]'
                    : 'text-gray-600 hover:bg-[#F0F4EE] hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white',
                )}
                onClick={() => {
                  if (value === source) return
                  setSource(value)
                  setShowFilters(false)
                  const nextQuery = [value, source].some(item => item === 'lector-mangas' || item === 'newcatharsis') ? '' : query
                  search(nextQuery, true, filters, value)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {source !== 'newcatharsis' && <SearchBar
          key={source}
          onSearch={handleSearchSubmit}
          initialQuery={query}
          placeholder={source === 'lector-mangas' ? 'Escribe un título o pega un enlace'
            : source === 'zonatmo' ? 'Título de la obra en ZonaTMO' : 'Título, autor, género...'}
          showFilters={false}
        />}
      </motion.div>

      {source === 'newcatharsis' && <NewcatharsisAdd />}

      {source === 'zonatmo' && (
        <details className="card group mb-5">
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#54805C] dark:text-gray-100 sm:px-5 [&::-webkit-details-marker]:hidden">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#E7EFE4] text-[#416B49] dark:bg-[#294831] dark:text-[#D8ECD8]">
              <Link2 aria-hidden="true" className="size-4" />
            </span>
            <span className="flex-1">Guardar desde un enlace de ZonaTMO</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-gray-500 transition-transform group-open:rotate-180 dark:text-gray-400" />
          </summary>
          <form onSubmit={importZonaTmoLink} className="space-y-4 border-t border-gray-100 p-4 dark:border-gray-700 sm:p-5">
            <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
              <Input
                id="zonatmo-import-url"
                label="Enlace a la ficha"
                type="url"
                name="url"
                placeholder="https://zonatmo.org/library/…"
                autoComplete="off"
                required
              />
              <Input
                id="zonatmo-import-title"
                label="Título"
                name="title"
                maxLength={255}
                placeholder="Nombre de la obra"
                hint="Puedes dejarlo vacío si ZonaTMO carga la ficha."
              />
            </div>
            {importError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">{importError}</p>}
            <Button type="submit" isLoading={importing} className="w-full sm:w-auto">Añadir a mi biblioteca</Button>
          </form>
        </details>
      )}

      {source === 'anilist' && <SearchFilters
        filters={filters}
        onFiltersChange={handleFilterChange}
        onClear={handleClearFilters}
        onApply={handleApplyFilters}
        isOpen={showFilters}
        onToggle={() => setShowFilters(!showFilters)}
      />}

      {hasSearched && (
        <SearchPageHeader 
          query={source === 'lector-mangas' && isUrl(query) ? (results[0]?.title || 'el enlace') : (query || 'filtros seleccionados')}
          resultCount={results.length} 
          onLayoutChange={setLayout} 
          layout={layout}
        />
      )}

      {notice && <p role="status" className="mb-4 text-sm text-bl-sand">{notice}</p>}
      {source === 'zonatmo' && notice && query && (
        <Button variant="outline" size="sm" asChild>
          <a href={`https://zonatmo.org/biblioteca?filter_by=title&title=${encodeURIComponent(query)}`} target="_blank" rel="noreferrer">
            Buscar directamente en ZonaTMO
          </a>
        </Button>
      )}
      <AnimatePresence mode="popLayout">
        {loading && !hasSearched ? (
          <SearchResultsSkeleton count={8} />
        ) : (
          <SearchResults
            results={results}
            isLoading={loading}
            hasSearched={hasSearched && (!notice || results.length > 0)}
            query={source === 'lector-mangas' && isUrl(query) ? 'el enlace' : (query || 'los filtros seleccionados')}
            onLoadMore={handleLoadMore}
            hasMore={hasMore}
            isLoadingMore={isLoadingMore}
            layout={layout}
          />
        )}
      </AnimatePresence>

      {source === 'anilist' && !hasSearched && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-12"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {[
              { icon: Sparkles, title: 'Búsqueda inteligente', desc: 'Busca por título, autor, género o tags. Resultados de AniList en tiempo real.' },
              { icon: SearchIcon, title: 'Filtros avanzados', desc: 'Filtra por género, tags, estado de publicación y orden.' },
              { icon: Grid, title: 'Añade a tu biblioteca', desc: 'Guarda obras, rastrea tu progreso y recibe notificaciones de capítulos nuevos.' },
            ].map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card p-6 text-center hover:shadow-elevated transition-shadow"
              >
                <div className="w-14 h-14 rounded-2xl bg-bl-sage/10 flex items-center justify-center mx-auto mb-4">
                  <item.icon className="w-7 h-7 text-bl-sage" />
                </div>
                <h3 className="font-display font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-bl-sand text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>

          <div className="card p-6 bg-gradient-to-r from-bl-sage/10 to-bl-rose/10 rounded-2xl">
            <h3 className="font-display text-xl font-semibold text-gray-900 mb-3 text-center">
              Búsquedas populares
            </h3>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                'Jinx', 'Killing Stalking', 'Painter of the Night', 'Semantic Error',
                'BJ Alex', 'Love or Hate', 'Dear Door', 'Sign', 'Under the Green Light',
                'Omegaverse', 'Office BL', 'Historical BL', 'Fantasy BL'
              ].map((term) => (
                <Button
                  key={term}
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSearchSubmit(term)}
                  className="bg-white/50 hover:bg-white"
                >
                  {term}
                </Button>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
