import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import iconSprite from '../design/icons.svg?raw'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Inline sprite so `<use href="#i-name"/>` resolves anywhere in the app. */}
    <div hidden dangerouslySetInnerHTML={{ __html: iconSprite }} />
    <App />
  </StrictMode>,
)
