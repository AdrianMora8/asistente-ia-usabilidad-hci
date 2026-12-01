import { crearSlug } from '../export/formato'

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Documento completo del prototipo propuesto por la IA.
 * La política de seguridad prohíbe scripts, recursos externos y envío de formularios; además
 * la vista previa se muestra en un iframe con `sandbox` vacío.
 */
export function documentoPrototipo(titulo: string, html: string): string {
  return [
    '<!doctype html>',
    '<html lang="es">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'\">",
    `<title>${escaparHtml(titulo)}</title>`,
    '</head>',
    `<body>${html}</body>`,
    '</html>',
  ].join('\n')
}

export function nombreArchivoPrototipo(sistema: string, ahora: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0')
  const fecha = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`
  return `prototipo-${crearSlug(sistema || 'sistema')}-${fecha}.html`
}
