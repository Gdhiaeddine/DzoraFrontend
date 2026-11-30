/**
 * Client-Side Image Compression Utility
 * Resizes and compresses user-uploaded images using HTML5 Canvas.
 * Reduces file sizes from 5-15MB down to ~80-150KB while preserving crisp resolution.
 */

export interface CompressionOptions {
  maxDimension?: number
  quality?: number
  mimeType?: 'image/jpeg' | 'image/webp'
}

/**
 * Compresses a single File or Blob to a base64 DataURL
 */
export async function compressImageFile(
  file: File,
  options: CompressionOptions = {}
): Promise<string> {
  const { maxDimension = 1400, quality = 0.82, mimeType = 'image/jpeg' } = options

  return new Promise((resolve, reject) => {
    // Basic validation
    if (!file.type.startsWith('image/')) {
      return reject(new Error('Le fichier sélectionné n\'est pas une image valide.'))
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier image.'))
    reader.onload = (e) => {
      const img = new Image()
      img.onerror = () => reject(new Error('Impossible de décoder l\'image.'))
      img.onload = () => {
        try {
          let { width, height } = img

          // Calculate aspect ratio scale
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width)
              width = maxDimension
            } else {
              width = Math.round((width * maxDimension) / height)
              height = maxDimension
            }
          }

          // Create offscreen canvas
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, width)
          canvas.height = Math.max(1, height)

          const ctx = canvas.getContext('2d')
          if (!ctx) {
            // Fallback to original data URL if 2D context fails
            return resolve(e.target?.result as string)
          }

          // Fill white background in case of transparent PNG converted to JPEG
          if (mimeType === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(0, 0, width, height)
          }

          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, 0, 0, width, height)

          // Export compressed data URL
          const compressedDataUrl = canvas.toDataURL(mimeType, quality)
          resolve(compressedDataUrl)
        } catch (err) {
          reject(err)
        }
      }
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Compresses multiple files in parallel
 */
export async function compressMultipleImages(
  files: FileList | File[],
  options: CompressionOptions = {}
): Promise<string[]> {
  const fileArray = Array.from(files)
  const results = await Promise.all(
    fileArray.map((file) => compressImageFile(file, options))
  )
  return results
}
