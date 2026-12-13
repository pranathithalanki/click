import { createRoot } from 'react-dom/client'
import { App } from './pages/App'
import '@fontsource-variable/fredoka/index.css'
import '@fontsource-variable/nunito/index.css'
import './theme/base.css'

createRoot(document.getElementById('root')!).render(<App />)
