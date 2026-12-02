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

/**
 * Base visual de todo prototipo (vista previa y archivo descargado). Se escribe con :where() para que tenga
 * especificidad 0: cualquier estilo que traiga la propuesta de la IA la reemplaza, pero un HTML sencillo igual se ve
 * cuidado (tipografía, campos, botones, tablas y foco).
 */
export const ESTILO_BASE_PROTOTIPO = `
:where(*,*::before,*::after){box-sizing:border-box}
:where(html){-webkit-text-size-adjust:100%}
:where(body){margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1b2130;background:#f3f5fa;-webkit-font-smoothing:antialiased}
:where(h1,h2,h3,h4){line-height:1.25;margin:0 0 .5em;color:#111a2e;letter-spacing:-.01em}
:where(h1){font-size:1.75rem;font-weight:800}
:where(h2){font-size:1.3rem;font-weight:700}
:where(h3){font-size:1.1rem;font-weight:700}
:where(p){margin:0 0 .9em}
:where(a){color:#2547c9;text-underline-offset:3px}
:where(label){display:block;font-weight:600;font-size:.92rem;margin-bottom:6px;color:#25304a}
:where(input,select,textarea){width:100%;font:inherit;color:inherit;padding:11px 14px;min-height:44px;background:#fff;border:1px solid #c5cde0;border-radius:10px;transition:border-color .15s,box-shadow .15s}
:where(input:hover,select:hover,textarea:hover){border-color:#8793b3}
:where(input:focus,select:focus,textarea:focus){outline:none;border-color:#2547c9;box-shadow:0 0 0 4px rgba(37,71,201,.18)}
:where(input[type=checkbox],input[type=radio]){width:auto;min-height:0}
:where(button){font:inherit;font-weight:700;min-height:44px;padding:10px 20px;color:#fff;background:linear-gradient(135deg,#2f55d4,#1e3aa8);border:0;border-radius:10px;cursor:pointer;box-shadow:0 4px 12px rgba(30,58,168,.28);transition:transform .15s,box-shadow .15s,filter .15s}
:where(button:hover){filter:brightness(1.08);transform:translateY(-1px);box-shadow:0 8px 18px rgba(30,58,168,.32)}
:where(button:active){transform:none;box-shadow:none}
:where(button[disabled]){opacity:.55;cursor:not-allowed;transform:none}
:where(:focus-visible){outline:3px solid #f59e0b;outline-offset:2px}
:where(table){width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #dde3f0;border-radius:12px;overflow:hidden;font-size:.94rem}
:where(th){text-align:left;font-size:.78rem;text-transform:uppercase;letter-spacing:.04em;color:#4a5670;background:#eef1f9;padding:12px 14px;border-bottom:1px solid #dde3f0}
:where(td){padding:12px 14px;border-bottom:1px solid #edf0f7}
:where(tbody tr:last-child td){border-bottom:0}
:where(tbody tr:hover td){background:#f7f9fe}
:where(hr){border:0;border-top:1px solid #dde3f0;margin:20px 0}
@media (prefers-reduced-motion:reduce){:where(*){transition:none!important}}
`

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
    `<style>${ESTILO_BASE_PROTOTIPO}</style>`,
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
