/**
 * Client-Side Video Compressor & Optimizer Utility
 * Compresses uploaded product videos directly in the browser using HTML5 Video, Canvas, and MediaRecorder.
 * Downscales resolution to 720p, optimizes bitrate (~1.5 Mbps), and generates a crisp video poster thumbnail.
 */

export interface VideoCompressionOptions {
  maxDimension?: number // max width or height, default 720
  targetBitrate?: number // bits per second, default 1_500_000 (1.5 Mbps)
  maxDurationSeconds?: number // default 60 seconds
  maxInputSizeMb?: number // default 100 MB
}

export interface VideoCompressionResult {
  dataUrl: string
  blob: Blob
  thumbnail: string // DataURL poster image
  duration: number // Duration in seconds
  originalSize: number // In bytes
  compressedSize: number // In bytes
  reductionPercent: number
  mimeType: string
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes === 0) return '0 Ko'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Octets', 'Ko', 'Mo', 'Go']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i] || 'Mo'}`
}

/**
 * Extracts a thumbnail (poster) from a video file at a given timestamp
 */
export async function extractVideoThumbnail(
  videoFile: File | Blob,
  seekTime = 0.5
): Promise<{ thumbnail: string; duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true
    video.crossOrigin = 'anonymous'

    const url = URL.createObjectURL(videoFile)
    video.src = url

    const cleanup = () => {
      URL.revokeObjectURL(url)
      video.remove()
    }

    video.onerror = () => {
      cleanup()
      reject(new Error('Impossible de lire le fichier vidéo.'))
    }

    video.onloadedmetadata = () => {
      // Choose seek time within bounds
      const targetTime = Math.min(seekTime, Math.max(0, video.duration - 0.1))
      video.currentTime = targetTime
    }

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, video.videoWidth || 640)
        canvas.height = Math.max(1, video.videoHeight || 360)

        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const thumbnail = canvas.toDataURL('image/jpeg', 0.82)
          const duration = video.duration || 0
          const width = video.videoWidth
          const height = video.videoHeight
          cleanup()
          resolve({ thumbnail, duration, width, height })
        } else {
          cleanup()
          resolve({ thumbnail: '', duration: video.duration || 0, width: video.videoWidth, height: video.videoHeight })
        }
      } catch (err) {
        cleanup()
        reject(err)
      }
    }
  })
}

/**
 * Chooses the most compatible MediaRecorder MIME type supported by the browser
 */
function getSupportedVideoMimeType(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return 'video/webm'
  }

  const types = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
  ]

  for (const t of types) {
    if (MediaRecorder.isTypeSupported(t)) {
      return t
    }
  }

  return 'video/webm'
}

/**
 * Converts a Blob to a base64 DataURL
 */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Erreur de conversion de la vidéo.'))
    reader.onload = () => resolve(reader.result as string)
    reader.readAsDataURL(blob)
  })
}

/**
 * Compresses and downscales a video file in the browser
 */
export async function compressVideoFile(
  file: File,
  options: VideoCompressionOptions = {},
  onProgress?: (percent: number) => void
): Promise<VideoCompressionResult> {
  const {
    maxDimension = 720,
    targetBitrate = 1_500_000,
    maxDurationSeconds = 60,
    maxInputSizeMb = 100,
  } = options

  // Basic validation
  if (!file.type.startsWith('video/') && !file.name.match(/\.(mp4|mov|webm|ogg|m4v)$/i)) {
    throw new Error('Le fichier sélectionné n\'est pas une vidéo valide (formats acceptés : MP4, MOV, WebM).')
  }

  const fileSizeMb = file.size / (1024 * 1024)
  if (fileSizeMb > maxInputSizeMb) {
    throw new Error(
      `Le fichier vidéo est trop volumineux (${fileSizeMb.toFixed(1)} Mo). La taille maximale autorisée est de ${maxInputSizeMb} Mo.`
    )
  }

  onProgress?.(5)

  // Step 1: Extract poster thumbnail and metadata
  const { thumbnail, duration, width: rawWidth, height: rawHeight } = await extractVideoThumbnail(file, 0.5)

  if (duration > maxDurationSeconds) {
    throw new Error(
      `La vidéo dure ${Math.round(duration)} secondes. La durée maximale autorisée pour une démonstration produit est de ${maxDurationSeconds} secondes.`
    )
  }

  onProgress?.(15)

  // Check MediaRecorder availability
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    // Fallback: Return raw data URL if MediaRecorder is unsupported
    const dataUrl = await blobToDataUrl(file)
    return {
      dataUrl,
      blob: file,
      thumbnail,
      duration: Math.round(duration),
      originalSize: file.size,
      compressedSize: file.size,
      reductionPercent: 0,
      mimeType: file.type || 'video/mp4',
    }
  }

  // Step 2: Compute scaled dimensions
  let targetWidth = rawWidth
  let targetHeight = rawHeight

  if (rawWidth > maxDimension || rawHeight > maxDimension) {
    if (rawWidth > rawHeight) {
      targetHeight = Math.round((rawHeight * maxDimension) / rawWidth)
      targetWidth = maxDimension
    } else {
      targetWidth = Math.round((rawWidth * maxDimension) / rawHeight)
      targetHeight = maxDimension
    }
  }

  // Enforce even dimensions for encoders
  targetWidth = Math.max(2, targetWidth - (targetWidth % 2))
  targetHeight = Math.max(2, targetHeight - (targetHeight % 2))

  // Step 3: Setup playback and canvas stream
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.crossOrigin = 'anonymous'

    const videoUrl = URL.createObjectURL(file)
    video.src = videoUrl

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d', { alpha: false })

    if (!ctx) {
      URL.revokeObjectURL(videoUrl)
      video.remove()
      return reject(new Error('Impossible d\'initialiser le moteur de rendu vidéo.'))
    }

    const mimeType = getSupportedVideoMimeType()
    const stream = canvas.captureStream(30) // 30 FPS

    let mediaRecorder: MediaRecorder
    try {
      mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: targetBitrate,
      })
    } catch {
      // Fallback without explicit bitrate
      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType })
      } catch (err) {
        URL.revokeObjectURL(videoUrl)
        video.remove()
        return reject(new Error('Votre navigateur ne supporte pas la compression vidéo directe.'))
      }
    }

    const chunks: Blob[] = []
    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data)
      }
    }

    let animationFrameId: number | null = null
    let isFinished = false

    const cleanup = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
      }
      URL.revokeObjectURL(videoUrl)
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
    }

    mediaRecorder.onstop = async () => {
      try {
        const compressedBlob = new Blob(chunks, { type: mimeType })
        onProgress?.(95)

        // If compressed is unexpectedly larger than original (rare, e.g. already ultra-compressed video), use original
        const finalBlob = compressedBlob.size < file.size ? compressedBlob : file
        const dataUrl = await blobToDataUrl(finalBlob)

        const reduction = Math.max(
          0,
          Math.round(((file.size - finalBlob.size) / file.size) * 100)
        )

        onProgress?.(100)
        cleanup()

        resolve({
          dataUrl,
          blob: finalBlob,
          thumbnail,
          duration: Math.round(duration),
          originalSize: file.size,
          compressedSize: finalBlob.size,
          reductionPercent: reduction,
          mimeType,
        })
      } catch (err) {
        cleanup()
        reject(err)
      }
    }

    video.onerror = () => {
      cleanup()
      reject(new Error('Erreur de lecture du flux vidéo.'))
    }

    video.oncanplay = () => {
      if (isFinished) return

      // Draw loop
      const renderFrame = () => {
        if (video.paused || video.ended) return

        ctx.drawImage(video, 0, 0, targetWidth, targetHeight)

        if (video.duration > 0) {
          const pct = Math.min(90, Math.round(15 + (video.currentTime / video.duration) * 75))
          onProgress?.(pct)
        }

        animationFrameId = requestAnimationFrame(renderFrame)
      }

      mediaRecorder.start(200) // 200ms chunk intervals
      video.playbackRate = 1.5 // Speed up processing slightly
      video.play().catch((err) => {
        cleanup()
        reject(new Error('Échec du démarrage de l\'optimisation vidéo : ' + err.message))
      })

      animationFrameId = requestAnimationFrame(renderFrame)
    }

    video.onended = () => {
      if (isFinished) return
      isFinished = true
      if (mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop()
      }
    }
  })
}
