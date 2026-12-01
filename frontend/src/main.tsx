import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/global.css'
import './styles/estructura.css'
import './styles/modulos.css'
import './styles/tema.css'
import App from './App'
import { SesionProvider } from './state/SesionContext'
import { estadoInicial } from './state/sesion'

const parametros = new URLSearchParams(window.location.search)
if (parametros.get('fidelidad') === 'media') {
  document.documentElement.classList.add('midfi')
}

const { estado, demo } = estadoInicial(window.location.search)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SesionProvider inicial={estado} persistir={!demo}>
      <App />
    </SesionProvider>
  </StrictMode>,
)
