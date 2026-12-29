import type { CSSProperties } from 'react'
import { canSpeak, speak } from '../core/speech'
import { LANG_NAME, LANGS, type Lang, type Word } from '../core/types'
import { isReading, partsOf, type Part } from '../core/word'

const HTML_LANG: Record<Lang, string> = { ja: 'ja', ko: 'ko', zh: 'zh-Hans', en: 'en' }

export function Term({ word, lang }: { word: Word; lang: Lang }) {
  return <span className={`term term-${lang}`} lang={HTML_LANG[lang]}>{word[lang]}</span>
}

function partName(word: Word, part: Part): string {
  if (isReading(part)) return '발음'
  if (part === 'zh' || (part === 'ja' && /\p{Script=Han}/u.test(word.ja))) return '한자'
  return LANG_NAME[part as Lang]
}

export function PartText({ word, part }: { word: Word; part: Part }) {
  if (part === 'kana') return <span className="reading reading-ja" lang="ja">{word.kana}</span>
  if (part === 'pinyin') return <span className="reading reading-zh">{word.pinyin}</span>
  if (part === 'ipa') return <span className="reading reading-en">[{word.ipa}]</span>
  return <Term word={word} lang={part} />
}

interface Props {
  word: Word
  langs?: Lang[]
  covered?: Set<Part>
  /** 없으면 모두 보이기만 한다. */
  onToggle?: (part: Part) => void
  /** 언어별로 마지막에 고른 답 */
  verdicts?: Partial<Record<Lang, boolean>>
  onJudge?: (lang: Lang, knows: boolean) => void
}

/** 한 단어를 언어마다 한 칸씩 나눠 보여 준다. 글자와 발음을 따로 여닫고, 답은 언어마다 한다. */
export function Sheet({ word, langs = LANGS, covered, onToggle, verdicts, onJudge }: Props) {
  const longest = Math.max(3, ...langs.map((l) => (l === 'en' ? 0 : [...word[l]].length)))
  return (
    <div className={`sheet sheet-${langs.length}`} style={{ '--fit': Math.min(8, longest) } as CSSProperties}>
      {langs.map((lang) => {
        const parts = partsOf(word, lang)
        return (
          <div key={lang} className={`cell cell-${lang}`}>
            <span className="cell-lang">{LANG_NAME[lang]}</span>
            {canSpeak && parts.length > 0 && <SpeakButton word={word} lang={lang} />}
            <div className="slots">
              {parts.length === 0 && <span className="none">비어 있어요</span>}
              {parts.map((part) => {
                const kind = isReading(part) ? 'slot-reading' : 'slot-term'
                if (!onToggle) return <div key={part} className={`slot ${kind}`}><PartText word={word} part={part} /></div>
                const closed = !!covered?.has(part)
                const name = partName(word, part)
                return (
                  <button key={part} className={`slot ${kind} ${closed ? 'slot-closed' : ''}`} aria-expanded={!closed} title={closed ? undefined : `${name} 가리기`} onClick={() => onToggle(part)}>
                    {closed ? `${name} 보기` : <PartText word={word} part={part} />}
                  </button>
                )
              })}
            </div>
            {onJudge && parts.length > 0 && (
              <div className="judge" role="group" aria-label={`${LANG_NAME[lang]}를 아나요?`}>
                <button aria-pressed={verdicts?.[lang] === false} onClick={() => onJudge(lang, false)}>모르겠어요</button>
                <button aria-pressed={verdicts?.[lang] === true} onClick={() => onJudge(lang, true)}>알겠어요</button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export const toggled = (set: Set<Part>, part: Part) => {
  const next = new Set(set)
  if (!next.delete(part)) next.add(part)
  return next
}

export function SpeakButton({ word, lang }: { word: Word; lang: Lang }) {
  return (
    <button type="button" className="speak" aria-label={`${LANG_NAME[lang]} 발음 듣기`} title="발음 듣기" onClick={() => speak(word[lang], lang)}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
      </svg>
    </button>
  )
}

export function Trap({ word }: { word: Word }) {
  if (!word.trap) return null
  return <p className="trap"><strong>헷갈리기 쉬워요</strong> {word.trap}</p>
}
