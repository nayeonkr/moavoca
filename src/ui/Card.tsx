import { useState } from 'react'
import { showableIn } from '../core/layout'
import { LANG_NAME, type Lang, type Word } from '../core/types'
import { allParts, coveredFor, type Part } from '../core/word'
import { Sheet, toggled, Trap } from './Sheet'

export type Verdicts = Partial<Record<Lang, boolean>>

interface Props {
  word: Word
  /** 카드에 놓을 언어와 순서 */
  langs: Lang[]
  show: Part[]
  verdicts: Verdicts
  onJudge: (lang: Lang, knows: boolean) => void
}

/** 항상 보기로 고른 것만 열린 채 시작하는 카드. 단어나 선택이 바뀌면 key를 바꿔 처음 상태로 되돌린다. */
export function WordCard({ word, langs, show, verdicts, onJudge }: Props) {
  const [covered, setCovered] = useState(() => coveredFor(word, show))
  const open = covered.size === 0
  return (
    <>
      <Sheet word={word} langs={langs} covered={covered} onToggle={(p) => setCovered((c) => toggled(c, p))} verdicts={verdicts} onJudge={onJudge} />
      <button className="link center" onClick={() => setCovered(open ? coveredFor(word, show) : new Set())}>{open ? '다시 가리기' : '모두 보기'}</button>
      {open && <Trap word={word} />}
    </>
  )
}
export const cardKey = (word: Word, show: Part[], langs: Lang[]) => [word.id, ...show, ...[...langs].sort()].join(' ')

const PART_NAME: Record<Part, string> = {
  ko: LANG_NAME.ko, ja: '일본어 한자', kana: '일본어 발음', zh: '중국어 한자', pinyin: '중국어 발음', en: '영어 단어', ipa: '영어 발음',
}

interface PickerProps {
  langs: Lang[]
  show: Part[]
  onChange: (show: Part[]) => void
}

/** 카드를 넘겨도 계속 열려 있을 것을 고른다. */
export function ShowPicker({ langs, show, onChange }: PickerProps) {
  return (
    <fieldset className="show">
      <legend>항상 보기</legend>
      <div className="chips">
        {showableIn(langs).map((p) => {
          const on = show.includes(p)
          return (
            <button type="button" key={p} aria-pressed={on} onClick={() => onChange(on ? show.filter((x) => x !== p) : [...show, p])}>
              {PART_NAME[p]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** 접어 두었다가 필요할 때만 여는 항상 보기 */
export function ShowPanel(props: PickerProps) {
  const on = showableIn(props.langs).filter((p) => props.show.includes(p))
  return (
    <details className="panel">
      <summary>항상 보기: <strong>{on.length ? on.map((p) => PART_NAME[p]).join(', ') : '없음 (모두 가리기)'}</strong></summary>
      <ShowPicker {...props} />
    </details>
  )
}

export const hasSomethingOpen = (word: Word, show: Part[]) => coveredFor(word, show).size < allParts(word).length
