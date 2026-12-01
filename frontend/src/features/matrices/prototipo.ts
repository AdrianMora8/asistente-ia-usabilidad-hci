import { crearSlug } from '../export/formato'

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Guion de la vista previa navegable: los enlaces del menú de la propuesta no navegan (evitan abrir «#» dentro del
 * marco aislado); avisan a la página que la muestra para que cambie a la propuesta de esa pantalla. Los enlaces
 * internos (#principal) siguen funcionando. Solo se incluye en la vista previa, nunca en el archivo descargado.
 */
export const GUION_NAVEGACION = `document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var id=a.getAttribute('href').slice(1);if(id&&document.getElementById(id))return;e.preventDefault();var t=(a.textContent||'').trim();if(t&&window.parent!==window)parent.postMessage({asistente:'navegar',etiqueta:t},'*');});`

/** Huella SHA-256 de GUION_NAVEGACION: la política de seguridad solo deja ejecutar ese script exacto. */
export const HUELLA_GUION_NAVEGACION = 'sha256-ZHcQGoGIperrb8OngzWCXILobXusbSzy3ztQTG/jBjw='

/**
 * Documento completo del prototipo propuesto por la IA.
 * La política de seguridad prohíbe scripts, recursos externos y envío de formularios; además
 * la vista previa se muestra en un iframe con `sandbox`. Con `navegable` se permite únicamente el guion
 * de navegación del menú (por su huella), y el iframe debe llevar `sandbox="allow-scripts"` sin `allow-same-origin`.
 */
export function documentoPrototipo(titulo: string, html: string, opciones: { navegable?: boolean } = {}): string {
  const navegable = opciones.navegable === true
  const politica = `default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'${
    navegable ? `; script-src '${HUELLA_GUION_NAVEGACION}'` : ''
  }`
  return [
    '<!doctype html>',
    '<html lang="es">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${politica}">`,
    `<title>${escaparHtml(titulo)}</title>`,
    '</head>',
    `<body>${html}${navegable ? `<script>${GUION_NAVEGACION}</script>` : ''}</body>`,
    '</html>',
  ].join('\n')
}

export function nombreArchivoPrototipo(sistema: string, ahora: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0')
  const fecha = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`
  return `prototipo-${crearSlug(sistema || 'sistema')}-${fecha}.html`
}
