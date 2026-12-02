import { v2 as cloudinary } from 'cloudinary'

const FOLDER = 'portfolio'
const ALLOWED_FORMATS = 'jpg,jpeg,png,webp,gif,avif'

function credentials() {
  const {
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: apiSecret,
  } = process.env
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null
}

// A short-lived permission slip: the browser may upload to our folder, only these file types.
export function signUpload() {
  const creds = credentials()
  if (!creds) return null

  const timestamp = Math.round(Date.now() / 1000)
  const params = { allowed_formats: ALLOWED_FORMATS, folder: FOLDER, timestamp }
  const signature = cloudinary.utils.api_sign_request(params, creds.apiSecret)

  return {
    cloudName: creds.cloudName,
    apiKey: creds.apiKey,
    timestamp,
    signature,
    folder: FOLDER,
    allowedFormats: ALLOWED_FORMATS,
  }
}

// Images are either files bundled with the site or uploads in this account's Cloudinary.
export function isAllowedImageSrc(src) {
  if (/^\/(?:projects|images)\/[\w.-]+$/.test(src)) return true
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  return Boolean(cloudName) && src.startsWith(`https://res.cloudinary.com/${cloudName}/image/upload/`)
}

export function imagePublicIds(project) {
  const gallery = Array.isArray(project.gallery) ? project.gallery : []
  return [project.cover, ...gallery].map((image) => image?.publicId).filter(Boolean)
}

// Best effort: removes images we uploaded (never anything outside our folder).
export async function deleteImages(publicIds) {
  const creds = credentials()
  const ids = publicIds.filter((id) => typeof id === 'string' && id.startsWith(`${FOLDER}/`))
  if (!creds || ids.length === 0) return

  cloudinary.config({
    cloud_name: creds.cloudName,
    api_key: creds.apiKey,
    api_secret: creds.apiSecret,
    secure: true,
  })
  await Promise.allSettled(ids.map((id) => cloudinary.uploader.destroy(id, { invalidate: true })))
}

