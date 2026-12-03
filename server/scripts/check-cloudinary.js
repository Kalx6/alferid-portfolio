import 'dotenv/config'
import { signUpload, deleteImages } from '../src/images.js'

const env = process.env
const cloud = env.CLOUDINARY_CLOUD_NAME ?? ''
const key = env.CLOUDINARY_API_KEY ?? ''
const secret = env.CLOUDINARY_API_SECRET ?? ''

console.log('Cloud name:', cloud || '(missing)', cloud !== cloud.trim() ? '<- has stray spaces' : '')
console.log('API key:', /^\d{15}$/.test(key) ? 'looks right (15 digits)' : `looks WRONG (length ${key.length})`)
console.log(
  'API secret length:',
  secret.length,
  '(usually 27)',
  secret.includes('*') ? '<- contains * (you copied the hidden version)' : '',
  secret !== secret.trim() ? '<- has stray spaces' : '',
)

const slip = signUpload()
if (!slip) {
  console.log('One of the three values is missing in .env')
  process.exit(1)
}

const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

const form = new FormData()
form.append('file', png)
form.append('api_key', slip.apiKey)
form.append('timestamp', String(slip.timestamp))
form.append('signature', slip.signature)
form.append('folder', slip.folder)
form.append('allowed_formats', slip.allowedFormats)

const res = await fetch(`https://api.cloudinary.com/v1_1/${slip.cloudName}/image/upload`, {
  method: 'POST',
  body: form,
})
const body = await res.json().catch(() => ({}))
console.log('Cloudinary answered:', res.status, body.error?.message ?? 'OK')

if (res.ok) {
  await deleteImages([body.public_id])
  console.log('Upload works. The test image was removed again.')
}
