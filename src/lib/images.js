// Cloudinary can resize on the fly; files bundled with the site are returned unchanged.
export function imageUrl(src, width) {
  if (!src.includes('res.cloudinary.com') || !src.includes('/image/upload/')) return src
  return src.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width}/`)
}
