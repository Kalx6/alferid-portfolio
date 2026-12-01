const WIDTHS = [480, 800, 1200, 1600]

function isCloudinary(src) {
  return src.includes('res.cloudinary.com') && src.includes('/image/upload/')
}

// Cloudinary resizes and compresses on the fly (c_limit never enlarges an image).
// Files bundled with the site are returned unchanged.
export function imageUrl(src, width) {
  if (!isCloudinary(src)) return src
  return src.replace('/image/upload/', `/image/upload/c_limit,f_auto,q_auto,w_${width}/`)
}

// Props for an <img>: a set of widths plus a hint of how wide it will be shown.
export function imageProps(src, sizes, { widths = WIDTHS, fallbackWidth = 1200 } = {}) {
  if (!isCloudinary(src)) return { src }
  return {
    src: imageUrl(src, fallbackWidth),
    srcSet: widths.map((width) => `${imageUrl(src, width)} ${width}w`).join(', '),
    sizes,
  }
}
