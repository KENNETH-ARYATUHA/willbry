import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BarChart3,
  Bot,
  FileText,
  Image,
  ImagePlus,
  Package,
  Pencil,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Sidebar from '../../components/layout/Sidebar'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Input } from '../../components/ui/Input'
import { adminListImages, uploadImage, deleteImage } from '../../services/admin.service'
import type { CreateImageDto } from '../../services/admin.service'
import { uploadToCloudinary, MAX_IMAGE_MB, MAX_VIDEO_MB } from '../../lib/cloudinary'

const adminItems = [
  { label: 'Dashboard', href: '/admin', icon: BarChart3 },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { label: 'Blog', href: '/admin/blog', icon: FileText },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Gallery', href: '/admin/gallery', icon: Image },
  { label: 'AI Config', href: '/admin/ai-config', icon: Bot },
  { label: 'Analytics', href: '/admin/analytics', icon: Settings },
]

interface GalleryImage {
  id: string
  url: string
  caption?: string
  category: string
  media_type?: string
  active: boolean
  created_at: string
}

type GalleryForm = CreateImageDto & { media_type: 'image' | 'video' }

const emptyForm: GalleryForm = { url: '', caption: '', category: '', media_type: 'image' }

const looksLikeVideo = (u: string) => /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(u)

export default function AdminGallery() {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState<GalleryImage | null>(null)
  const [form, setForm] = useState<GalleryForm>(emptyForm)
  const [uploading, setUploading] = useState(false)

  const { data: images = [], isLoading } = useQuery({
    queryKey: ['admin-gallery'],
    queryFn: adminListImages,
    staleTime: 1000 * 30,
    select: (raw) => (Array.isArray(raw) ? raw : []) as GalleryImage[],
  })

  const uploadMutation = useMutation({
    mutationFn: (dto: GalleryForm) => uploadImage(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-gallery'] })
      toast.success('Added to gallery')
      closeModal()
    },
    onError: () => toast.error('Failed to add to gallery'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteImage(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-gallery'] })
      toast.success('Deleted')
    },
    onError: () => toast.error('Failed to delete'),
  })

  // Backend has no PUT /admin/gallery/:id so we delete + re-add to edit
  const editMutation = useMutation({
    mutationFn: async ({ id, dto }: { id: string; dto: GalleryForm }) => {
      await deleteImage(id)
      await uploadImage(dto)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-gallery'] })
      toast.success('Updated')
      closeModal()
    },
    onError: () => toast.error('Failed to update'),
  })

  const openAdd = () => {
    setEditTarget(null)
    setForm(emptyForm)
    setShowModal(true)
  }

  const openEdit = (img: GalleryImage) => {
    setEditTarget(img)
    setForm({
      url: img.url,
      caption: img.caption ?? '',
      category: img.category,
      media_type: img.media_type === 'video' ? 'video' : 'image',
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditTarget(null)
    setForm(emptyForm)
  }

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const { url, mediaType } = await uploadToCloudinary(file)
      setForm((f) => ({ ...f, url, media_type: mediaType }))
      toast.success('File uploaded')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleSubmit = () => {
    if (uploading) return toast.error('Please wait for the upload to finish')
    if (!form.url.trim()) return toast.error('Choose a file first (or paste a link)')
    if (!form.category.trim()) return toast.error('Category is required')

    if (editTarget) {
      editMutation.mutate({ id: editTarget.id, dto: form })
    } else {
      uploadMutation.mutate(form)
    }
  }

  const busy = uploadMutation.isPending || editMutation.isPending

  return (
    <main className="flex min-h-screen bg-willbry-light">
      <div className="hidden lg:block">
        <Sidebar items={adminItems} title="Admin Panel" />
      </div>

      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-willbry-teal">
                Gallery CMS
              </p>
              <h1 className="mt-3 text-4xl font-black tracking-tight text-willbry-green-900">
                Manage visual stories
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600">
                Upload and manage photos and videos from farms, products, events, trainings, and partnerships.
              </p>
            </div>
            <Button leftIcon={<ImagePlus size={16} />} onClick={openAdd}>
              Upload Photo or Video
            </Button>
          </div>

          {isLoading ? (
            <p className="text-sm text-gray-500">Loading...</p>
          ) : images.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-willbry-green-200 bg-white p-12 text-center">
              <p className="font-black text-willbry-green-900">Nothing here yet.</p>
              <p className="mt-2 text-sm text-gray-500">Click Upload Photo or Video to add your first one.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {images.map((image) => (
                <article
                  key={image.id}
                  tabIndex={0}
                  title={image.caption ?? image.category}
                  className="group overflow-hidden rounded-2xl border border-willbry-green-100 bg-white shadow-card"
                >
                  <div className="relative">
                    {image.media_type === 'video' ? (
                      <video
                        src={image.url}
                        className="h-44 w-full bg-black object-cover"
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={image.url}
                        alt={image.caption ?? image.category}
                        className="h-44 w-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://placehold.co/600x300?text=Image+not+found'
                        }}
                      />
                    )}
                    <div className="pointer-events-none absolute left-2 top-2 flex gap-1">
                      <Badge variant="teal" size="sm">{image.category}</Badge>
                      {!image.active && (
                        <span className="rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">
                          Hidden
                        </span>
                      )}
                    </div>
                    {image.caption && (
                      <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-black/85 via-black/30 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                        <p className="line-clamp-6 text-xs font-semibold leading-5 text-white">
                          {image.caption}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 p-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Pencil size={14} />}
                      onClick={() => openEdit(image)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<Trash2 size={14} />}
                      onClick={() => {
                        if (window.confirm('Delete this item permanently?')) {
                          deleteMutation.mutate(image.id)
                        }
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      Delete
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[2rem] bg-white p-8 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-black text-willbry-green-900">
                {editTarget ? 'Edit item' : 'Upload photo or video'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="grid gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-black text-willbry-green-900">
                  Photo or video *
                </label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFile}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<ImagePlus size={14} />}
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading || busy}
                  >
                    {uploading ? 'Uploading...' : form.url ? 'Choose a different file' : 'Choose file'}
                  </Button>
                  <span className="text-xs text-gray-500">
                    Photos up to {MAX_IMAGE_MB} MB, videos up to {MAX_VIDEO_MB} MB
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-black text-willbry-green-900">
                  Or paste a link
                </label>
                <Input
                  placeholder="https://..."
                  value={form.url}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      url: e.target.value,
                      media_type: looksLikeVideo(e.target.value) ? 'video' : 'image',
                    })
                  }
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-black text-willbry-green-900">
                  Caption
                </label>
                <Input
                  placeholder="e.g. Community training session"
                  value={form.caption ?? ''}
                  onChange={(e) => setForm({ ...form, caption: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-black text-willbry-green-900">
                  Category *
                </label>
                <Input
                  placeholder="e.g. Farm Activities, Events, Products"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>

              {form.url &&
                (form.media_type === 'video' ? (
                  <video
                    src={form.url}
                    controls
                    className="mt-2 h-48 w-full rounded-2xl bg-black object-contain"
                  />
                ) : (
                  <img
                    src={form.url}
                    alt="Preview"
                    className="mt-2 h-48 w-full rounded-2xl object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                ))}
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSubmit} disabled={busy || uploading}>
                {busy ? 'Saving...' : editTarget ? 'Save changes' : 'Add to gallery'}
              </Button>
              <Button variant="secondary" onClick={closeModal} disabled={busy}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}