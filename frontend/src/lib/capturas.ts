/** Capturas de la pantalla actual que se adjuntan a la propuesta de interfaz para que la IA las vea. */

export interface Captura {
  id: string
  nombre: string
  mime: 'image/jpeg'
  /** Imagen en base64, sin el prefijo data:. */
  datos: string
  /** Para mostrar la miniatura. */
  vista: string
}

export const MAX_CAPTURAS = 3
export const TIPOS_ACEPTADOS = ['image/png', 'image/jpeg', 'image/webp']

/** El backend admite hasta 1,8 millones de caracteres de base64 por imagen. */
const MAX_BASE64 = 1_700_000
const MAX_ARCHIVO = 15 * 1024 * 1024
const LADOS = [1400, 1100, 900, 700]
const CALIDADES = [0.82, 0.7, 0.6]

/** Devuelve el motivo si el archivo no sirve como captura, o null si es válido. */
export function motivoInvalido(archivo: { type: string; size: number; name: string }): string | null {
  if (!TIPOS_ACEPTADOS.includes(archivo.type)) {
    return `«${archivo.name}» no es una imagen PNG, JPG o WebP.`
  }
  if (archivo.size > MAX_ARCHIVO) {
    return `«${archivo.name}» pesa más de 15 MB. Usa una captura más pequeña.`
  }
  return null
}

/** Separa el base64 de un data URL; devuelve null si no tiene el formato esperado. */
export function base64DeDataUrl(dataUrl: string): string | null {
  const partes = /^data:image\/[a-z+]+;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)
  return partes ? partes[1] : null
}

function cargarImagen(archivo: File): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolver(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      rechazar(new Error(`No se pudo leer «${archivo.name}».`))
    }
    img.src = url
  })
}

/**
 * Reduce la imagen (lado máximo y calidad JPEG) hasta que quepa en el límite del backend. Una captura de pantalla
 * completa pesa varios MB; al reducirla se sigue leyendo bien y viaja mucho más rápido.
 */
export async function reducirImagen(archivo: File): Promise<Captura> {
  const motivo = motivoInvalido(archivo)
  if (motivo) throw new Error(motivo)
  const img = await cargarImagen(archivo)
  for (const lado of LADOS) {
    const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.max(1, Math.round(img.naturalWidth * escala))
    lienzo.height = Math.max(1, Math.round(img.naturalHeight * escala))
    const ctx = lienzo.getContext('2d')
    if (!ctx) throw new Error('Este navegador no permite reducir imágenes.')
    // Las capturas con fondo transparente (PNG) se pasan a JPEG sobre blanco.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, lienzo.width, lienzo.height)
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height)
    for (const calidad of CALIDADES) {
      const vista = lienzo.toDataURL('image/jpeg', calidad)
      const datos = base64DeDataUrl(vista)
      if (datos && datos.length <= MAX_BASE64) {
        return { id: crypto.randomUUID(), nombre: archivo.name || 'captura', mime: 'image/jpeg', datos, vista }
      }
    }
  }
  throw new Error(`«${archivo.name}» es demasiado grande incluso reducida. Prueba con una captura más pequeña.`)
}
