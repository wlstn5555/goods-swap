export interface ImageCompressOptions {
  /** 결과 이미지의 가로/세로 최대 길이(px). 기본값 1200 */
  maxDimension?: number
  /** JPEG 품질(0~1). 기본값 0.78 */
  quality?: number
}

const DEFAULT_MAX_DIMENSION = 1200
const DEFAULT_QUALITY = 0.78

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('이미지를 읽지 못했어요.'))
      }
    }

    reader.onerror = () => {
      reject(new Error('이미지를 읽지 못했어요.'))
    }

    reader.readAsDataURL(file)
  })
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () =>
      reject(new Error('이미지를 불러오지 못했어요.'))

    image.src = src
  })
}

/**
 * 업로드한 이미지를 브라우저 Canvas로 리사이즈·압축해 JPEG Base64 Data URL로 변환한다.
 * - 가로/세로 중 긴 쪽을 maxDimension 이하로 비율을 유지해 축소한다(원본이 더 작으면 확대하지 않음).
 * - 투명 배경이 검게 변하지 않도록 흰색 배경을 먼저 채운 뒤 그린다.
 * - GIF는 애니메이션 보존을 위해 변환하지 않고 원본 그대로 Data URL로 읽는다.
 */
export async function compressImageToDataUrl(
  file: File,
  options: ImageCompressOptions = {},
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('이미지 파일만 업로드할 수 있어요.')
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION
  const quality = options.quality ?? DEFAULT_QUALITY

  // GIF를 Canvas에 그리면 첫 프레임만 남아 애니메이션이 사라지므로 원본을 유지한다.
  if (file.type === 'image/gif') {
    return readFileAsDataUrl(file)
  }

  const objectUrl = URL.createObjectURL(file)

  try {
    const image = await loadImageElement(objectUrl)
    const width = image.naturalWidth || image.width
    const height = image.naturalHeight || image.height

    if (!width || !height) {
      throw new Error('이미지 크기를 확인하지 못했어요.')
    }

    const scale = Math.min(1, maxDimension / Math.max(width, height))
    const targetWidth = Math.max(1, Math.round(width * scale))
    const targetHeight = Math.max(1, Math.round(height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('이미지를 변환하지 못했어요.')
    }

    // 투명 PNG가 JPEG 변환 시 검게 나오지 않도록 흰색 배경을 먼저 채운다.
    context.fillStyle = '#FFFFFF'
    context.fillRect(0, 0, targetWidth, targetHeight)
    context.drawImage(image, 0, 0, targetWidth, targetHeight)

    const dataUrl = canvas.toDataURL('image/jpeg', quality)

    if (!dataUrl.startsWith('data:image/jpeg')) {
      throw new Error('이미지를 변환하지 못했어요.')
    }

    return dataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
