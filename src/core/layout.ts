import { LANGS, type Lang, type Word } from './types'
import { partLang, SHOWABLE, type Part } from './word'

/** 카드에 놓을 언어의 순서와, 그중 숨긴 언어. 숨겨도 자리는 기억한다. */
export interface Layout {
  order: Lang[]
  hidden: Lang[]
}
export const DEFAULT_LAYOUT: Layout = { order: LANGS, hidden: [] }

export const visibleLangs = (l: Layout) => l.order.filter((x) => !l.hidden.includes(x))

/** 저장된 값이 깨졌거나 비어 있어도 네 언어가 한 번씩 들어 있고, 하나는 보이게 한다. */
export function cleanLayout(raw: Partial<Layout> | undefined): Layout {
  const known = (list: unknown) => (Array.isArray(list) ? [...new Set(list)].filter((x): x is Lang => LANGS.includes(x)) : [])
  const order = known(raw?.order)
  const hidden = known(raw?.hidden)
  return { order: [...order, ...LANGS.filter((l) => !order.includes(l))], hidden: hidden.length < LANGS.length ? hidden : [] }
}

export function toggleLang(l: Layout, lang: Lang): Layout {
  if (l.hidden.includes(lang)) return { ...l, hidden: l.hidden.filter((x) => x !== lang) }
  return visibleLangs(l).length > 1 ? { ...l, hidden: [...l.hidden, lang] } : l
}

export function moveLang(l: Layout, lang: Lang, by: -1 | 1): Layout {
  const order = [...l.order]
  const at = order.indexOf(lang)
  const to = at + by
  if (to < 0 || to >= order.length) return l
  ;[order[at], order[to]] = [order[to], order[at]]
  return { ...l, order }
}

/** 숨긴 언어를 비운 단어. 카드, 목록, 외우기는 모두 이것만 보므로 숨긴 언어가 새지 않는다. */
export function viewOf(w: Word, langs: Lang[]): Word {
  const on = (l: Lang, text: string) => (langs.includes(l) ? text : '')
  return {
    ...w, ko: on('ko', w.ko), ja: on('ja', w.ja), kana: on('ja', w.kana),
    zh: on('zh', w.zh), pinyin: on('zh', w.pinyin), en: on('en', w.en), ipa: on('en', w.ipa),
  }
}

/** 지금 보이는 언어에서 고를 수 있는 항상 보기 항목. 카드와 같은 순서다. */
export const showableIn = (langs: Lang[]): Part[] => langs.flatMap((l) => SHOWABLE.filter((p) => partLang(p) === l))
