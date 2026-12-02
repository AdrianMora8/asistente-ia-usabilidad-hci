import { base64DeDataUrl, motivoInvalido } from './capturas'

describe('capturas de la pantalla', () => {
  it('acepta PNG, JPG y WebP', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/webp']) {
      expect(motivoInvalido({ type, size: 1000, name: 'a' })).toBeNull()
    }
  })

  it('rechaza otros formatos y archivos demasiado grandes', () => {
    expect(motivoInvalido({ type: 'application/pdf', size: 10, name: 'informe.pdf' })).toContain('no es una imagen')
    expect(motivoInvalido({ type: 'image/gif', size: 10, name: 'a.gif' })).toContain('PNG, JPG o WebP')
    expect(motivoInvalido({ type: 'image/png', size: 16 * 1024 * 1024, name: 'grande.png' })).toContain('15 MB')
  })

  it('extrae el base64 de un data URL y rechaza lo que no lo es', () => {
    expect(base64DeDataUrl('data:image/jpeg;base64,AAAA')).toBe('AAAA')
    expect(base64DeDataUrl('data:image/png;base64,AB+/=')).toBe('AB+/=')
    expect(base64DeDataUrl('data:text/html;base64,AAAA')).toBeNull()
    expect(base64DeDataUrl('hola')).toBeNull()
  })
})
