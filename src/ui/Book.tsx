import { useRef, useState } from 'react'
import { visibleLangs, type Layout } from '../core/layout'
import { cardOf, isKnown, type Progress } from '../core/srs'
import { LANGS, type Lang, type Word } from '../core/types'
import { allParts, coveredFor, langsOf, matches, type Part } from '../core/word'
import { BASE_THEMES } from '../data/words'
import { cardKey, ShowPanel, WordCard, type Verdicts } from './Card'
import { LayoutPanel } from './LayoutPanel'
import { PartText } from './Sheet'

const TRAP = '헷갈리는 단어'

export function themesOf(words: Word[]): string[] {
  return ['전체', ...new Set([...words.filter((w) => w.custom).map((w) => w.theme), ...BASE_THEMES]), TRAP]
}
export const inTheme = (w: Word, theme: string) => theme === '전체' || (theme === TRAP ? !!w.trap : w.theme === theme)

/** 목록에도 항상 보기로 고른 것만 보여 답이 새지 않게 한다. */
const listed = (w: Word, show: Part[], langs: Lang[]): Part[] => {
  const covered = coveredFor(w, show)
  const open = allParts(w, langs).filter((p) => !covered.has(p))
  return open.length ? open.slice(0, 3) : langs.filter((l) => w[l]).slice(0, 1)
}

const verdictsOf = (w: Word, progress: Progress): Verdicts =>
  Object.fromEntries(LANGS.flatMap((l) => {
    const card = cardOf(progress, w.id, l)
    return card && (card.known || card.box === 0) ? [[l, isKnown(card)]] : []
  }))

const SHORT: Record<Lang, string> = { ja: '일', ko: '한', zh: '중', en: '영' }
function KnownTag({ word, progress }: { word: Word; progress: Progress }) {
  const known = langsOf(word).filter((l) => isKnown(cardOf(progress, word.id, l)))
  return known.length ? <span className="known-tag">{known.map((l) => SHORT[l]).join(' ')} 외움</span> : null
}

interface Props {
  /** 숨긴 언어를 비운 단어들 */
  words: Word[]
  /** 검색과 수정에 쓰는 원래 단어들 */
  originals: Word[]
  layout: Layout
  onLayout: (l: Layout) => void
  progress: Progress
  selected: string
  onSelect: (id: string) => void
  show: Part[]
  onShow: (show: Part[]) => void
  onJudge: (id: string, lang: Lang, knows: boolean) => void
  onEdit: (w: Word) => void
  onDelete: (id: string) => void
}

export function Book({ words, originals, progress, layout, onLayout, show, onShow, selected, onSelect, onJudge, onEdit, onDelete }: Props) {
  const [theme, setTheme] = useState('전체')
  const [query, setQuery] = useState('')
  const stage = useRef<HTMLElement>(null)
  const themes = themesOf(words)
  const active = themes.includes(theme) ? theme : '전체'
  const langs = visibleLangs(layout)
  const found = new Set(originals.filter((w) => matches(w, query)).map((w) => w.id))
  const list = words.filter((w) => inTheme(w, active) && found.has(w.id))
  const word = words.find((w) => w.id === selected) ?? words[0]
  const at = list.findIndex((w) => w.id === word.id)
  const next = list[at + 1]

  const pick = (id: string) => {
    onSelect(id)
    // 좁은 화면에서는 단어 카드가 목록 위에 있으므로 보이도록 올려 준다.
    if (stage.current && stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="book">
      <section className="stage" ref={stage} aria-label="단어 카드">
        <div>
          <LayoutPanel layout={layout} onChange={onLayout} />
          <ShowPanel langs={langs} show={show} onChange={onShow} />
        </div>
        <WordCard key={cardKey(word, show, langs)} word={word} langs={langs} show={show} verdicts={verdictsOf(word, progress)} onJudge={(lang, knows) => onJudge(word.id, lang, knows)} />
        <div className="row wide">
          <button className="btn" disabled={at <= 0} onClick={() => pick(list[at - 1].id)}>이전 단어</button>
          <button className="btn primary" disabled={!next} onClick={() => pick(next.id)}>다음 단어</button>
        </div>
        {word.custom && <Manage key={word.id} word={word} onEdit={() => onEdit(originals.find((w) => w.id === word.id)!)} onDelete={onDelete} />}
      </section>

      <section className="index" aria-label="단어 목록">
        <input type="search" aria-label="단어 찾기" placeholder="한글, 한자, 가나, 병음, 영어로 찾기" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="chips" role="group" aria-label="주제">
          {themes.map((t) => (
            <button key={t} aria-pressed={t === active} onClick={() => setTheme(t)}>{t}</button>
          ))}
        </div>
        {list.length ? (
          <ul className="words">
            {list.map((w) => (
              <li key={w.id}>
                <button aria-current={w.id === word.id || undefined} onClick={() => pick(w.id)}>
                  <span className="terms">{listed(w, show, langs).map((p) => <PartText key={p} word={w} part={p} />)}</span>
                  <KnownTag word={w} progress={progress} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">찾는 단어가 없어요. <a href="#add">직접 추가하기</a></p>
        )}
      </section>
    </div>
  )
}

function Manage({ word, onEdit, onDelete }: { word: Word; onEdit: () => void; onDelete: (id: string) => void }) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="row">
      <button className="link" onClick={onEdit}>수정</button>
      {confirming ? (
        <>
          <button className="link danger" onClick={() => onDelete(word.id)}>학습 기록까지 삭제</button>
          <button className="link" onClick={() => setConfirming(false)}>취소</button>
        </>
      ) : (
        <button className="link danger" onClick={() => setConfirming(true)}>삭제</button>
      )}
    </div>
  )
}
