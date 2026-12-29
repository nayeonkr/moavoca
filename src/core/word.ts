import { LANGS, type Lang, type Word } from './types'

/** 카드에서 따로 가리고 열 수 있는 조각 */
export type Part = Lang | 'kana' | 'pinyin' | 'ipa'

const READING = { ja: 'kana', zh: 'pinyin', en: 'ipa' } as const
export const isReading = (p: Part) => p === 'kana' || p === 'pinyin' || p === 'ipa'

export const partLang = (p: Part): Lang => (p === 'kana' ? 'ja' : p === 'pinyin' ? 'zh' : p === 'ipa' ? 'en' : p)

/** 그 언어 칸에 실제로 있는 조각들. 글자와 발음이 따로 있으면 둘 다 나온다. */
export function partsOf(w: Word, lang: Lang): Part[] {
  if (!w[lang]) return []
  if (lang === 'ko') return [lang]
  const reading = READING[lang]
  return w[reading] && w[reading] !== w[lang] ? [lang, reading] : [lang]
}

export const allParts = (w: Word, langs = LANGS): Part[] => langs.flatMap((l) => partsOf(w, l))
/** ‘항상 보기’에서 고를 수 있는 것과 그 순서 */
export const SHOWABLE: Part[] = ['ko', 'ja', 'kana', 'zh', 'pinyin', 'en', 'ipa']

/** 항상 보기로 고르지 않은 조각들. 카드를 처음 펼칠 때 가려 둔다. */
export function coveredFor(w: Word, show: Part[]): Set<Part> {
  const parts = allParts(w)
  const open = (p: Part) =>
    show.includes(p) ||
    // 발음이 따로 없는 가나 단어(パン)는 표기가 곧 발음이다.
    (p === 'ja' && show.includes('kana') && !parts.includes('kana') && !/\p{Script=Han}/u.test(w.ja))
  return new Set(parts.filter((p) => !open(p)))
}

export const langsOf = (w: Word): Lang[] => LANGS.filter((l) => w[l])

/** 네 언어 중 둘 이상 있어야 단어로 저장한다. */
export const isUsable = (w: Word) => langsOf(w).length >= 2

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/\s+/g, '')

/** 성조 없이 친 병음, 한자, 가나, 한글, 영어 모두로 찾는다. */
export function matches(w: Word, query: string): boolean {
  const q = fold(query)
  return !q || [w.ja, w.kana, w.ko, w.hanja, w.zh, w.zhT, w.pinyin, w.en].some((s) => fold(s).includes(q))
}

/** crypto.randomUUID는 https에서만 쓸 수 있어서, 같은 와이파이의 폰으로 열 때는 없다. */
export const newId = () => `my:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
