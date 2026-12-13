import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Link2 } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { lectorMangasService, libraryService, manhwaService, zonaTmoService } from '../../services/api'

function catharsisIdentifier(value) {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value)) return value.toLowerCase()
  const url = new URL(value)
  if (url.origin !== 'https://newcatharsis.dig-it.info' || url.username || url.password) return null
  return url.pathname.match(/^\/manga\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/chapter\/\d+(?:\.\d+)?)?\/?$/i)?.[1].toLowerCase()
}

const linkSources = {
  'lector-mangas': {
    label: 'Lector Mangas',
    placeholder: 'https://lector-mangas.lat/comics/…',
    preview: (value) => lectorMangasService.getWork(value),
    save: (work) => libraryService.addToLibrary({
      lector_mangas_url: `https://lector-mangas.lat/comics/${work.lector_mangas_slug}`,
    }),
  },
  zonatmo: {
    label: 'ZonaTMO',
    placeholder: 'https://zonatmo.org/library/…',
    preview: (value) => zonaTmoService.getWork(value),
    save: (work) => libraryService.addToLibrary({
      zonatmo_path: work.zonatmo_path,
      title: work.title,
      zonatmo_link_only: Boolean(work.source_unavailable),
      preserve_progress: true,
    }),
  },
  newcatharsis: {
    label: 'Catharsis',
    placeholder: 'Enlace o ID de la obra',
    async preview(value) {
      let slug
      try { slug = catharsisIdentifier(value) } catch { /* El texto no es un enlace válido. */ }
      if (!slug) throw new Error('Pega el enlace o el ID de una obra de Catharsis.')
      const { preview, existing } = await manhwaService.previewNewcatharsis(slug)
      return {
        slug: preview.slug || slug,
        id: existing?.id,
        title: preview.titulo || existing?.title || slug,
        cover_image: preview.portada_url || existing?.cover_image,
        chapters: preview.n_capitulos ?? existing?.chapters,
      }
    },
    async save(work) {
      const manhwaId = work.id || (await manhwaService.getOrCreateFromNewcatharsis(work.slug)).id
      return libraryService.addToLibrary({ manhwa_id: manhwaId, preserve_progress: true })
    },
  },
}

export function WorkLinkAdd({ source }) {
  const provider = linkSources[source]
  const navigate = useNavigate()
  const [url, setUrl] = useState('')
  const [work, setWork] = useState(null)
  const [manualTitle, setManualTitle] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const previewWork = async (event) => {
    event.preventDefault()
    setWork(null)
    setError('')
    setLoading(true)
    try {
      if (manualTitle !== null) {
        setWork({ zonatmo_path: url.trim(), title: manualTitle.trim() })
      } else {
        const preview = await provider.preview(url.trim())
        if (!preview?.title?.trim()) throw new Error('La fuente no devolvió los datos de la obra.')
        setWork(preview)
        if (source === 'zonatmo' && preview.source_unavailable && !preview.id) {
          setManualTitle(preview.title)
        }
      }
    } catch (error) {
      if (source === 'zonatmo' && error.response?.status === 502) {
        setManualTitle('')
        setError('ZonaTMO no respondió. Escribe el título para preparar la ficha.')
      } else {
        setError(error.response?.data?.message || error.message || 'No se pudo cargar la vista previa.')
      }
    } finally {
      setLoading(false)
    }
  }

  const saveWork = async () => {
    setSaving(true)
    setError('')
    try {
      const entry = await provider.save(manualTitle === null ? work : {
        ...work, title: manualTitle.trim(), source_unavailable: true,
      })
      navigate(`/manhwa/${entry.manhwa_id}`)
    } catch (error) {
      setError(error.response?.data?.message || 'No se pudo añadir la obra a tu biblioteca.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card mb-5 p-4 sm:p-5" aria-labelledby="work-link-heading">
      <h2 id="work-link-heading" className="mb-3 flex items-center gap-2 font-display font-semibold text-gray-900 dark:text-gray-100">
        <Link2 aria-hidden="true" className="size-4 text-[#54805C] dark:text-[#9BC6A2]" />
        Añadir desde un enlace de {provider.label}
      </h2>
      <form onSubmit={previewWork} className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          id="work-source-link"
          aria-label={`Enlace de ${provider.label}`}
          type={source === 'newcatharsis' ? 'text' : 'url'}
          autoComplete="off"
          placeholder={provider.placeholder}
          value={url}
          required
          disabled={loading || saving}
          onChange={(event) => {
            setUrl(event.target.value)
            setWork(null)
            setManualTitle(null)
            setError('')
          }}
        />
        {manualTitle !== null && <Input
          id="zonatmo-fallback-title"
          aria-label="Título de la obra"
          placeholder="Título de la obra"
          value={manualTitle}
          maxLength={255}
          required
          disabled={loading || saving}
          onChange={(event) => {
            setManualTitle(event.target.value)
          }}
        />}
        <Button type="submit" isLoading={loading} disabled={!url.trim() || manualTitle?.trim() === '' || saving} className="shrink-0 whitespace-nowrap">
          Vista previa
        </Button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {work && (
        <div className="mt-4 flex items-start gap-4 border-t border-gray-100 pt-4 dark:border-gray-700">
          {work.cover_image ? (
            <img src={work.cover_image} alt="" className="h-24 w-16 shrink-0 rounded-lg object-cover" />
          ) : (
            <div className="grid h-24 w-16 shrink-0 place-items-center rounded-lg bg-bl-cream text-bl-sand dark:bg-gray-700">
              <BookOpen aria-hidden="true" className="size-6" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">{manualTitle ?? work.title}</h3>
            {work.source_unavailable && (
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Puedes guardar el enlace. La portada y los capítulos dependen de ZonaTMO.</p>
            )}
            {!work.source_unavailable && (work.external_chapters?.length ?? work.chapters) != null && (
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{work.external_chapters?.length ?? work.chapters} capítulos</p>
            )}
            <Button type="button" size="sm" isLoading={saving} disabled={loading || manualTitle?.trim() === ''} onClick={saveWork} className="mt-3">
              Guardar en biblioteca
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
