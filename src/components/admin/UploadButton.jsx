import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { checkImageFile, uploadImage } from '../../lib/uploadImage'

export default function UploadButton({ id, label, onUploaded }) {
  const { request } = useAuth()
  const inputRef = useRef(null)
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const uploading = progress !== null

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const problem = checkImageFile(file)
    if (problem) {
      setError(problem)
      return
    }

    setError('')
    setProgress(0)
    try {
      onUploaded(await uploadImage(file, request, setProgress))
    } catch (err) {
      console.error(err)
      setError(
        err.status === 503
          ? 'Image uploads are not set up yet.'
          : 'The upload failed. Please try again.',
      )
    } finally {
      setProgress(null)
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        onChange={handleFile}
        className="hidden"
        tabIndex={-1}
      />
      <button
        id={id}
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 border border-line px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] text-foreground transition-colors hover:border-foreground/40 disabled:cursor-wait disabled:opacity-60"
      >
        <ImagePlus size={15} aria-hidden="true" />
        {uploading ? `Uploading\u2026 ${progress}%` : label}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}
