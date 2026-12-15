const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined

export const MAX_IMAGE_MB = 10
export const MAX_VIDEO_MB = 100

export async function uploadToCloudinary(
  file: File,
): Promise<{ url: string; mediaType: 'image' | 'video' }> {
  if (!CLOUD || !PRESET) throw new Error('Uploads are not configured yet')

  const isVideo = file.type.startsWith('video/')
  const isImage = file.type.startsWith('image/')
  if (!isVideo && !isImage) throw new Error('Please choose an image or a video file')

  const maxMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB
  if (file.size > maxMb * 1024 * 1024) throw new Error('File is too large (max ' + maxMb + ' MB)')

  const body = new FormData()
  body.append('file', file)
  body.append('upload_preset', PRESET)

  const res = await fetch('https://api.cloudinary.com/v1_1/' + CLOUD + '/auto/upload', {
    method: 'POST',
    body,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.secure_url) {
    throw new Error(data?.error?.message ?? 'Upload failed')
  }
  return {
    url: data.secure_url as string,
    mediaType: data.resource_type === 'video' ? 'video' : 'image',
  }
}
export function downloadUrl(url: string, name?: string): string {
  const marker = '/upload/'
  if (!url.includes('res.cloudinary.com') || !url.includes(marker)) return url
  const safe = (name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  const flag = safe ? 'fl_attachment:' + safe : 'fl_attachment'
  return url.replace(marker, marker + flag + '/')
}