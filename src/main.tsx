import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import '@fontsource/klee-one/600.css'
import '@fontsource/gowun-batang/700.css'
import '@fontsource/andika/400.css'
import 'lxgw-wenkai-webfont/lxgwwenkai-bold.css'
import './style.css'
import './designs.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App'

// 디자인을 고르는 동안만 쓰는 스위치. /?design=1 ~ 5, 없으면 지금 디자인
document.documentElement.dataset.design = new URLSearchParams(location.search).get('design') ?? '0'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // 오프라인 지원만 빠지고 나머지는 그대로 동작한다.
  })
}
