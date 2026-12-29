import { moveLang, toggleLang, visibleLangs, type Layout } from '../core/layout'
import { LANG_NAME } from '../core/types'

const Arrow = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
  </svg>
)

/** 카드에 보여 줄 언어를 고르고 순서를 바꾼다. */
export function LayoutPanel({ layout, onChange }: { layout: Layout; onChange: (l: Layout) => void }) {
  const langs = visibleLangs(layout)
  return (
    <details className="panel">
      <summary>보여줄 언어: <strong>{langs.map((l) => LANG_NAME[l]).join(', ')}</strong></summary>
      <ul className="langs">
        {layout.order.map((l, i) => {
          const on = langs.includes(l)
          return (
            <li key={l}>
              <label>
                <input type="checkbox" checked={on} disabled={on && langs.length === 1} onChange={() => onChange(toggleLang(layout, l))} />
                {LANG_NAME[l]}
              </label>
              <button type="button" aria-label={`${LANG_NAME[l]} 앞으로`} disabled={i === 0} onClick={() => onChange(moveLang(layout, l, -1))}><Arrow up /></button>
              <button type="button" aria-label={`${LANG_NAME[l]} 뒤로`} disabled={i === layout.order.length - 1} onClick={() => onChange(moveLang(layout, l, 1))}><Arrow /></button>
            </li>
          )
        })}
      </ul>
    </details>
  )
}
