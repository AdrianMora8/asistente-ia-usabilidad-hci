import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Comportamiento común de los diálogos: el foco entra al abrir y vuelve al elemento anterior al cerrar, Tab da la
 * vuelta dentro del diálogo y Escape lo cierra.
 */
export function useDialogo(caja: RefObject<HTMLElement | null>, onCerrar: () => void) {
  const cerrarRef = useRef(onCerrar)
  useEffect(() => {
    cerrarRef.current = onCerrar
  })

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    const contenedor = caja.current
    contenedor?.querySelector<HTMLElement>('button')?.focus()

    function alTeclear(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        cerrarRef.current()
        return
      }
      if (evento.key !== 'Tab' || !contenedor) return
      const enfocables = [...contenedor.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')]
      if (enfocables.length === 0) return
      const primero = enfocables[0]
      const ultimo = enfocables[enfocables.length - 1]
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero.focus()
      }
    }
    window.addEventListener('keydown', alTeclear)
    return () => {
      window.removeEventListener('keydown', alTeclear)
      anterior?.focus()
    }
  }, [caja])
}
