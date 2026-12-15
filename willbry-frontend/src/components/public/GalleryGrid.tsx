import { useMemo, useState } from 'react'
import { X, Download, Image as ImageIcon } from 'lucide-react'
import { Button } from '../ui/Button'
import { downloadUrl } from '../../lib/cloudinary'

export interface GalleryItem {
  media_type?: string
  id: string
  url: string
  title?: string
  caption?: string
  category: string
}

interface GalleryGridProps {
  items: GalleryItem[]
  categories?: string[]
}

const isVideoItem = (item: GalleryItem) =>
  item.media_type === 'video' ||
  item.url.includes('/video/upload/') ||
  /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(item.url)
export default function GalleryGrid({ items, categories }: GalleryGridProps) {
  const [activeCategory, setActiveCategory] = useState('All')
  const [selected, setSelected] = useState<GalleryItem | null>(null)

  const allCategories = useMemo(() => {
    if (categories?.length) return ['All', ...categories]
    return ['All', ...Array.from(new Set(items.map((item) => item.category)))]
  }, [categories, items])

  const filtered = activeCategory === 'All'
    ? items
    : items.filter((item) => item.category === activeCategory)

  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-3">
        {allCategories.map((category) => (
          <Button
            key={category}
            size="sm"
            variant={activeCategory === category ? 'primary' : 'secondary'}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </Button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelected(item)}
              className="group relative overflow-hidden rounded-3xl bg-willbry-green-50 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
            >
              {isVideoItem(item) ? (
                <video src={item.url + '#t=0.1'}
                  className="h-72 w-full object-cover"
                  muted
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img
                  src={item.url}
                  alt={item.title || item.caption || 'WillBry gallery image'}
                  className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-willbry-green-900/80 via-transparent to-transparent opacity-90 transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100" />

              <div className="absolute bottom-0 left-0 right-0 p-5 text-left text-white transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-willbry-teal">
                  {item.category}
                </p>
                <h3 className="mt-1 line-clamp-3 text-lg font-black">
                  {item.title || item.caption || 'WillBry Field Activity'}
                </h3>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-willbry-green-200 bg-white p-12 text-center">
          <ImageIcon className="mx-auto h-10 w-10 text-willbry-green-300" />
          <p className="mt-3 text-sm font-semibold text-gray-600">No gallery images found.</p>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-willbry-green-900/80 p-4 backdrop-blur-sm">
          <a
            href={downloadUrl(selected.url, selected.title || selected.caption || selected.category)}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="absolute right-20 top-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-3 text-sm font-bold text-white transition-all hover:bg-white/20"
            aria-label="Download file"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Download</span>
          </a>
          <button
            onClick={() => setSelected(null)}
            className="absolute right-5 top-5 rounded-full bg-white/10 p-3 text-white transition-all hover:bg-white/20"
            aria-label="Close image preview"
          >
            <X size={22} />
          </button>

          <div className="max-h-[90vh] max-w-5xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            {isVideoItem(selected) ? (
              <video
                src={selected.url}
                controls
                autoPlay
                playsInline
                className="max-h-[60vh] w-full bg-black"
              />
            ) : (
              <img
                src={selected.url}
                alt={selected.title || selected.caption || 'Selected gallery image'}
                className="max-h-[60vh] w-full object-contain bg-black"
              />
            )}

            <div className="p-5">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-willbry-teal">
                {selected.category}
              </p>
              <h3 className="mt-1 text-xl font-black text-willbry-green-900">
                {selected.title || selected.caption || 'WillBry Gallery'}
              </h3>
              {selected.caption && selected.title && selected.caption !== selected.title && (
                <p className="mt-2 text-sm leading-6 text-gray-600">{selected.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}