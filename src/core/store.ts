import { cleanLayout, DEFAULT_LAYOUT, type Layout } from './layout'
import { keyOf, type Progress } from './srs'
import { LANGS, type Word } from './types'
import { SHOWABLE, type Part } from './word'

export interface Saved {
  progress: Progress
  custom: Word[]
  /** 카드에서 항상 열어 둘 것 */
  show: Part[]
  layout: Layout
}

const EMPTY: Saved = { progress: {}, custom: [], show: ['ko'], layout: DEFAULT_LAYOUT }

// 저장 위치를 아는 곳은 이 파일뿐이다. 계정 동기화를 붙일 때 여기만 바꾸면 된다.
const KEY = 'moavoca:v1'
/** 이름을 바꾸기 전에 저장한 기록도 읽어 온다. */
const OLD_KEY = 'world-master:v1'

export function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}')
    return {
      progress: perLanguage(raw.progress ?? {}),
      // 발음기호 칸이 생기기 전에 추가한 단어에는 빈칸을 채운다.
      custom: Array.isArray(raw.custom) ? raw.custom.map((w: Word) => ({ ...w, ipa: w.ipa ?? '' })) : [],
      show: Array.isArray(raw.show) ? SHOWABLE.filter((p) => raw.show.includes(p)) : EMPTY.show,
      layout: cleanLayout(raw.layout),
    }
  } catch {
    return EMPTY
  }
}

/** 단어 하나로 묶어 기록하던 때의 기록은 네 언어에 똑같이 옮긴다. */
function perLanguage(progress: Progress): Progress {
  return Object.fromEntries(
    Object.entries(progress).flatMap(([key, card]) => (key.includes('#') ? [[key, card]] : LANGS.map((l) => [keyOf(key, l), card]))),
  )
}

/** 저장에 실패하면 false (저장 공간 부족, 사생활 보호 모드 등) */
export function save(data: Saved): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
