import { useState } from 'react'
import { cardOf, isKnown, type Progress } from '../core/srs'
import { LANG_NAME, LANGS, type Lang, type Word } from '../core/types'
import { partsOf } from '../core/word'
import { PartText, Term } from './Sheet'

const dayOf = (time: number) => new Date(time).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })

export function Known({ words, progress, onForget }: { words: Word[]; progress: Progress; onForget: (id: string, lang: Lang) => void }) {
  const knownIn = (l: Lang) => words.filter((w) => w[l] && isKnown(cardOf(progress, w.id, l)))
  const [lang, setLang] = useState<Lang>(() => LANGS.find((l) => knownIn(l).length) ?? 'ja')
  const time = (w: Word) => cardOf(progress, w.id, lang)!.known!
  const list = knownIn(lang).sort((a, b) => time(b) - time(a))
  const days = new Map<string, Word[]>()
  for (const w of list) days.set(dayOf(time(w)), [...(days.get(dayOf(time(w))) ?? []), w])

  return (
    <div className="known">
      <h1>외운 단어</h1>
      <div className="chips" role="group" aria-label="언어">
        {LANGS.map((l) => <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>{LANG_NAME[l]} {knownIn(l).length}</button>)}
      </div>
      {!list.length && <p>{LANG_NAME[lang]}에서 ‘알겠어요’를 누른 단어가 날짜별로 여기에 모여요. <a href="#study">외우러 가기</a></p>}
      {[...days].map(([day, group]) => (
        <section key={day}>
          <h2>{day} <span>{group.length}개</span></h2>
          <ul className="words">
            {group.map((w) => {
              const meaning = (['ko', 'en', 'ja', 'zh'] as const).find((l) => l !== lang && w[l])
              return (
                <li key={w.id}>
                  <div className="known-row">
                    <span className="terms">
                      <span className="stack">{partsOf(w, lang).map((p) => <PartText key={p} word={w} part={p} />)}</span>
                      {meaning && <Term word={w} lang={meaning} />}
                    </span>
                    <button className="link" onClick={() => onForget(w.id, lang)}>다시 외우기</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
