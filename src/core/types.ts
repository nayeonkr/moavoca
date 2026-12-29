export type Lang = 'ja' | 'ko' | 'zh' | 'en'
export const LANGS: Lang[] = ['ja', 'ko', 'zh', 'en']
export const LANG_NAME: Record<Lang, string> = { ja: '일본어', ko: '한국어', zh: '중국어', en: '영어' }

/** 모르는 칸은 빈 문자열이다. */
export interface Word {
  id: string
  theme: string
  ja: string
  /** 후리가나 */
  kana: string
  ko: string
  /** 한국어 단어의 한자. 화면에는 보이지 않고 검색에만 쓴다. */
  hanja: string
  /** 간체 */
  zh: string
  pinyin: string
  /** 번체. 화면에는 보이지 않고 검색에만 쓴다. */
  zhT: string
  en: string
  /** 영어 발음기호(미국식). 앞뒤 대괄호는 화면에서 붙인다. */
  ipa: string
  /** 같은 한자가 나라마다 다른 뜻일 때의 설명 */
  trap?: string
  /** 직접 추가한 단어 */
  custom?: boolean
}
