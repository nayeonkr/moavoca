import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** 빌드된 JS/CSS 목록을 넣어 sw.js를 만든다. 폰트는 용량이 커서 쓰인 것만 실행 중에 저장한다. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const files = ['/', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', ...Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f)).map((f) => `/${f}`)]
      const source = readFileSync(new URL('./src/sw.js', import.meta.url), 'utf8')
      const version = createHash('sha256').update(source + files.join()).digest('hex').slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: source.replace('__FILES__', JSON.stringify(files)).replace('__VERSION__', JSON.stringify(version)),
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  // 폰트 조각이 CSS에 박히면 첫 화면이 무거워지므로 항상 파일로 둔다.
  build: { assetsInlineLimit: 0 },
})
