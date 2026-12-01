export const MAX_HTML = 40000;

function pasada(entrada: string): string {
  let html = entrada;

  // Comentarios y bloques que ejecutan o cargan contenido externo.
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(
    /<\s*(script|iframe|object|embed|applet|frame|frameset|noscript|template|svg|math|audio|video|canvas)\b[\s\S]*?<\s*\/\s*\1\s*>/gi,
    '',
  );
  html = html.replace(
    /<\s*\/?\s*(script|iframe|object|embed|applet|frame|frameset|link|meta|base|img|picture|source|track|svg|math|audio|video|canvas|noscript|template)\b[^>]*>/gi,
    '',
  );

  // Atributos peligrosos.
  html = html.replace(/\son[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/\s(?:formaction|action|srcdoc|ping|background|poster|style\s*=\s*["'][^"']*expression)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Solo se permiten enlaces internos (#): cualquier otro href o src se elimina.
  html = html.replace(/\s(?:href|src|xlink:href)\s*=\s*"(?!#)[^"]*"/gi, '');
  html = html.replace(/\s(?:href|src|xlink:href)\s*=\s*'(?!#)[^']*'/gi, '');
  html = html.replace(/\s(?:href|src|xlink:href)\s*=\s*(?![#"'])[^\s>]+/gi, '');

  // CSS que descarga recursos o ejecuta expresiones.
  html = html.replace(/@import[^;]*;?/gi, '');
  html = html.replace(/url\s*\(\s*(?!["']?\s*#)[^)]*\)/gi, 'none');
  html = html.replace(/expression\s*\([^)]*\)/gi, '');
  html = html.replace(/-moz-binding\s*:[^;}]*/gi, '');
  html = html.replace(/behavior\s*:[^;}]*/gi, '');

  return html;
}

/**
 * Limpia el HTML de un prototipo generado por la IA antes de enviarlo al navegador.
 * Es una defensa en profundidad: el frontend además lo muestra en un iframe con `sandbox` y CSP.
 * Devuelve una cadena vacía si el contenido es demasiado largo, para que se use el modo simulado.
 */
export function sanitizarHtml(entrada: string): string {
  if (entrada.length > MAX_HTML) return '';
  let html = entrada;
  // Se repite hasta que no cambie: quitar una etiqueta puede dejar otra armada (p. ej. "<scr<script></script>ipt>").
  for (let i = 0; i < 6; i++) {
    const siguiente = pasada(html);
    if (siguiente === html) break;
    html = siguiente;
  }
  return html.trim();
}
