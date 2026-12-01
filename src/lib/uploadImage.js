const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
const MAX_BYTES = 10 * 1024 * 1024

export function checkImageFile(file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Please choose a JPG, PNG, WebP, GIF, or AVIF image.'
  }
  if (file.size > MAX_BYTES) return 'This image is larger than 10 MB. Please choose a smaller one.'
  return null
}

// Uploads straight to Cloudinary, using a short-lived signature from our API.
export async function uploadImage(file, request, onProgress) {
  const slip = await request('/admin/uploads/sign', { method: 'POST' })

  const form = new FormData()
  form.append('file', file)
  form.append('api_key', slip.apiKey)
  form.append('timestamp', String(slip.timestamp))
  form.append('signature', slip.signature)
  form.append('folder', slip.folder)
  form.append('allowed_formats', slip.allowedFormats)

  const result = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${slip.cloudName}/image/upload`)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      let body = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        body = null
      }
      if (xhr.status >= 200 && xhr.status < 300 && body) resolve(body)
      else reject(new Error(body?.error?.message ?? 'Upload failed'))
    }
    xhr.onerror = () => reject(new Error('Network error during upload'))
    xhr.send(form)
  })

  return {
    src: result.secure_url,
    publicId: result.public_id,
    ratio: `${result.width} / ${result.height}`,
  }
}
