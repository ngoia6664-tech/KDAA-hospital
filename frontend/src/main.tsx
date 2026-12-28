// Điểm vào của ứng dụng.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { NhaCungCapPhien } from './shared/phien.tsx'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <NhaCungCapPhien>
        <App />
      </NhaCungCapPhien>
    </BrowserRouter>
  </StrictMode>,
)
