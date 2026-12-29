import { useEffect, useMemo, useState } from 'react'
import { showableIn, viewOf, visibleLangs, type Layout } from '../core/layout'
import { gradeQuiz, keyOf, mark, type Card } from '../core/srs'
import { load, save } from '../core/store'
import { LANGS, type Lang, type Word } from '../core/types'
import { langsOf, type Part } from '../core/word'
import { BASE_WORDS } from '../data/words'
import { Book } from './Book'
import { ImportFile } from './ImportFile'
import { Known } from './Known'
import { Study } from './Study'
import { WordForm } from './WordForm'

const TABS = [['book', '단어장'], ['study', '외우기'], ['known', '외운 단어'], ['add', '추가']] as const
type Tab = (typeof TABS)[number][0]
const tabFromHash = (): Tab => TABS.find(([id]) => `#${id}` === location.hash)?.[0] ?? 'book'

export function App() {
  const [saved, setSaved] = useState(load)
  const [saveFailed, setSaveFailed] = useState(false)
  const [tab, setTab] = useState(tabFromHash)
  const [selected, setSelected] = useState<string>(BASE_WORDS[0].id)
  const [editing, setEditing] = useState<Word | null>(null)

  useEffect(() => setSaveFailed(!save(saved)), [saved])
  useEffect(() => {
    const onHash = () => { setTab(tabFromHash()); setEditing(null); scrollTo(0, 0) }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  const words = useMemo(() => [...saved.custom, ...BASE_WORDS], [saved.custom])

  const langs = useMemo(() => visibleLangs(saved.layout), [saved.layout])
  const views = useMemo(() => words.map((w) => viewOf(w, langs)).filter((w) => langsOf(w).length), [words, langs])

  const update = (id: string, lang: Lang, change: (card: Card | undefined) => Card) =>
    setSaved((s) => ({ ...s, progress: { ...s.progress, [keyOf(id, lang)]: change(s.progress[keyOf(id, lang)]) } }))
  const setShow = (show: Part[]) => setSaved((s) => ({ ...s, show }))
  const setLayout = (layout: Layout) =>
    setSaved((s) => {
      // 항상 보기로 고른 언어를 숨겼다면 첫 번째 언어를 대신 열어 둔다.
      const next = visibleLangs(layout)
      const had = showableIn(visibleLangs(s.layout)).some((p) => s.show.includes(p))
      const has = showableIn(next).some((p) => s.show.includes(p))
      return { ...s, layout, show: had && !has ? [...s.show, next[0]] : s.show }
    })
  const judge = (id: string, lang: Lang, knows: boolean) => update(id, lang, (c) => mark(c, knows, Date.now()))

  const saveWord = (word: Word) => {
    setSaved((s) => ({
      ...s,
      custom: s.custom.some((w) => w.id === word.id) ? s.custom.map((w) => (w.id === word.id ? word : w)) : [word, ...s.custom],
    }))
    setSelected(word.id)
    setEditing(null)
    location.hash = 'book'
  }
  const addWords = (list: Word[]) => {
    setSaved((s) => ({ ...s, custom: [...list, ...s.custom] }))
    setSelected(list[0].id)
  }
  const deleteWord = (id: string) => {
    setSaved((s) => {
      const progress = { ...s.progress }
      for (const l of LANGS) delete progress[keyOf(id, l)]
      return { ...s, progress, custom: s.custom.filter((w) => w.id !== id) }
    })
    setSelected(BASE_WORDS[0].id)
  }

  return (
    <>
      <header className="top">
        <a className="brand" href="#book">moavoca</a>
        <nav aria-label="주요 메뉴">
          {TABS.map(([id, name]) => (
            <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
      </header>
      {saveFailed && <p className="alert" role="alert">이 브라우저에 기록을 저장할 수 없어요. 사생활 보호 모드인지, 저장 공간이 남아 있는지 확인해 주세요.</p>}
      <main>
        {tab === 'book' && !editing && (
          <Book words={views} originals={words} progress={saved.progress} layout={saved.layout} onLayout={setLayout} show={saved.show} onShow={setShow} selected={selected} onSelect={setSelected} onJudge={judge} onEdit={setEditing} onDelete={deleteWord} />
        )}
        {tab === 'study' && (
          <Study words={views} progress={saved.progress} layout={saved.layout} onLayout={setLayout} show={saved.show} onShow={setShow} onJudge={judge} onQuiz={(id, lang, ok) => update(id, lang, (c) => gradeQuiz(c, ok, Date.now()))} />
        )}
        {tab === 'known' && <Known words={words} progress={saved.progress} onForget={(id, lang) => judge(id, lang, false)} />}
        {tab === 'add' && <ImportFile existing={words} onAdd={addWords} />}
        {(tab === 'add' || (tab === 'book' && editing)) && (
          <WordForm key={editing?.id ?? 'new'} initial={editing} onSave={saveWord} onCancel={editing ? () => setEditing(null) : undefined} />
        )}
      </main>
    </>
  )
}
