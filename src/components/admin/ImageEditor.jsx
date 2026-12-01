import { X } from 'lucide-react'
import FormField, { fieldProps } from './FormField'
import UploadButton from './UploadButton'
import { imageUrl } from '../../lib/images'

export default function ImageEditor({ idPrefix, value, onChange, onRemove, errors = {} }) {
  const altId = `field-${idPrefix}-alt`
  const toneId = `field-${idPrefix}-tone`

  return (
    <div className="border border-line bg-surface/40 p-4 sm:p-5">
      <div className="grid gap-5 sm:grid-cols-[11rem_1fr]">
        <div
          className={`grid aspect-square place-items-center overflow-hidden ${
            value.tone === 'light' ? 'bg-white' : 'bg-surface-raised'
          }`}
        >
          <img src={imageUrl(value.src, 400)} alt="" className="max-h-full max-w-full object-contain" />
        </div>

        <div className="space-y-4">
          <FormField
            id={altId}
            label="Describe this image"
            required
            hint="For people who can't see it. Example: Logo on a wooden office wall."
            error={errors.alt}
          >
            <input
              type="text"
              maxLength={200}
              value={value.alt ?? ''}
              onChange={(event) => onChange({ ...value, alt: event.target.value })}
              {...fieldProps(altId, errors.alt)}
            />
          </FormField>

          <FormField
            id={toneId}
            label="Image background"
            hint="Pick Light if the artwork has a white background, like most logos."
          >
            <select
              value={value.tone}
              onChange={(event) => onChange({ ...value, tone: event.target.value })}
              {...fieldProps(toneId)}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </FormField>

          <div className="flex flex-wrap items-start gap-3">
            <UploadButton label="Replace image" onUploaded={(uploaded) => onChange({ ...value, ...uploaded })} />
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="inline-flex items-center gap-2 border border-line px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:border-red-400/60 hover:text-red-300"
              >
                <X size={15} aria-hidden="true" /> Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
