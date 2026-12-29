import { useEffect, useRef, useState } from 'react'
import { visibleLangs, type Layout } from '../core/layout'
import { buildSession, choices, dueOf, type Progress } from '../core/srs'
import { canSpeak } from '../core/speech'
import { LANG_NAME, type Lang, type Word } from '../core/types'
import type { Part } from '../core/word'
import { inTheme, themesOf } from './Book'
import { hasSomethingOpen, ShowPicker, WordCard, type Verdicts } from './Card'
import { LayoutPanel } from './LayoutPanel'
import { Sheet, SpeakButton, Term, Trap } from './Sheet'

type Mode = 'card' | 'quiz'
interface Props {
  words: Word[]
  progress: Progress
  layout: Layout
  onLayout: (l: Layout) => void
  show: Part[]
  onShow: (show: Part[]) => void
  onJudge: (id: string, lang: Lang, knows: boolean) => void
  onQuiz: (id: string, lang: Lang, correct: boolean) => void
}
interface Session {
  queue: Word[]
  total: number
  missed: Word[]
  turn: number
}

export function Study({ words, progress, layout, onLayout, show, onShow, onJudge, onQuiz }: Props) {
  const [mode, setMode] = useState<Mode>('card')
  const [wantFrom, setFrom] = useState<Lang>('ko')
  const [wantTo, setTo] = useState<Lang>('ja')
  const [theme, setTheme] = useState('전체')
  const [session, setSession] = useState<Session | null>(null)

  const visible = visibleLangs(layout)
  // 고른 언어를 숨기면 보이는 언어 가운데 앞의 것으로 대신한다.
  const from = visible.includes(wantFrom) ? wantFrom : visible[0]
  const others = visible.filter((l) => l !== from)
  const to = others.includes(wantTo) ? wantTo : (others[0] as Lang | undefined)

  const pool = words.filter((w) => inTheme(w, theme) && (mode === 'card' ? hasSomethingOpen(w, show) : w[from] && to && w[to]))
  const langs = mode === 'card' ? visible : to ? [to] : []
  const now = Date.now()
  const due = pool.filter((w) => (dueOf(w, progress, langs) ?? Infinity) <= now).length
  const fresh = pool.filter((w) => dueOf(w, progress, langs) === undefined).length

  const start = () => {
    const queue = buildSession(pool, progress, langs, Date.now())
    setSession({ queue, total: queue.length, missed: [], turn: 0 })
  }
  /** 다음 단어로 넘어간다. 모르는 것이 있었으면 이번 묶음 끝에 다시 나온다. */
  const advance = (ok: boolean) => {
    if (!session) return
    const [word, ...rest] = session.queue
    setSession({
      ...session,
      queue: ok ? rest : [...rest, word],
      missed: ok || session.missed.includes(word) ? session.missed : [...session.missed, word],
      turn: session.turn + 1,
    })
  }

  if (!session)
    return (
      <form className="setup" onSubmit={(e) => { e.preventDefault(); start() }}>
        <h1>{due ? `복습할 단어가 ${due}개 있어요` : fresh ? '새 단어를 외워 볼까요?' : '지금 복습할 단어는 없어요'}</h1>
        <p>{due || fresh ? '한 번에 최대 10개씩, 모르는 단어는 알 때까지 다시 나와요.' : '그래도 미리 한 번 더 볼 수 있어요.'}</p>
        <Pick label="방법" value={mode} onChange={setMode} options={[['card', '카드 넘기기'], ['quiz', '넷 중 고르기']]} />
        <LayoutPanel layout={layout} onChange={onLayout} />
        {mode === 'card' ? (
          <>
            <ShowPicker langs={visible} show={show} onChange={onShow} />
            {!pool.length && <p>문제로 볼 것을 하나 이상 골라 주세요. 나머지는 가려져요.</p>}
          </>
        ) : (
          <Pick
            label="문제로 볼 언어" value={from} options={visible.map((l) => [l, LANG_NAME[l]])}
            onChange={(l) => { setFrom(l); setTo(l === to ? from : to ?? from) }}
          />
        )}
        {mode === 'quiz' && (to
          ? <Pick label="답할 언어" value={to} onChange={setTo} options={others.map((l) => [l, LANG_NAME[l]])} />
          : <p>퀴즈를 풀려면 보여줄 언어를 두 개 이상 골라 주세요.</p>)}
        <Pick label="주제" value={theme} onChange={setTheme} options={themesOf(words).map((t) => [t, t])} />
        <button className="btn primary" disabled={!pool.length}>시작하기</button>
      </form>
    )

  const done = session.total - session.queue.length
  const word = session.queue[0]
  if (!word)
    return (
      <div className="setup">
        <h1>{session.total}개를 모두 마쳤어요</h1>
        {session.missed.length ? (
          <>
            <p>한 번 이상 몰랐던 단어예요. 10분 뒤부터 다시 복습할 수 있어요.</p>
            <ul className="words missed">
              {session.missed.map((w) => (
                <li key={w.id}><span className="terms">{visible.map((l) => <Term key={l} word={w} lang={l} />)}</span></li>
              ))}
            </ul>
          </>
        ) : (
          <p>모두 알고 있었어요.</p>
        )}
        <div className="row">
          <button className="btn primary" onClick={start}>이어서 외우기</button>
          <button className="btn" onClick={() => setSession(null)}>설정 바꾸기</button>
        </div>
      </div>
    )

  return (
    <div className="run">
      <div className="run-top">
        <progress max={session.total} value={done} aria-label="진행 상황" />
        <span>{done} / {session.total}</span>
        <button className="link" onClick={() => setSession(null)}>그만하기</button>
      </div>
      {mode === 'card'
        ? <CardTurn key={session.turn} word={word} langs={visible} show={show} onJudge={(lang, knows) => onJudge(word.id, lang, knows)} onNext={advance} />
        : to && <QuizTurn key={session.turn} word={word} words={words} langs={visible} from={from} to={to} onAnswer={(ok) => { onQuiz(word.id, to, ok); advance(ok) }} />}
    </div>
  )
}

/** 숫자키와 스페이스바. 버튼에 초점이 있을 때의 스페이스/엔터는 버튼에 맡긴다. */
function useKeys(handler: (key: string) => void) {
  const latest = useRef(handler)
  latest.current = handler
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === ' ' && e.target instanceof HTMLButtonElement) return
      if (e.key === ' ') e.preventDefault()
      latest.current(e.key)
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])
}

function CardTurn({ word, langs, show, onJudge, onNext }: { word: Word; langs: Lang[]; show: Part[]; onJudge: (lang: Lang, knows: boolean) => void; onNext: (ok: boolean) => void }) {
  // 지난번 답이 미리 눌려 있으면 헷갈리므로, 외우기에서는 이번에 고른 것만 표시한다.
  const [verdicts, setVerdicts] = useState<Verdicts>({})
  const missed = Object.values(verdicts).includes(false)
  return (
    <>
      <WordCard word={word} langs={langs} show={show} verdicts={verdicts} onJudge={(lang, knows) => { setVerdicts((v) => ({ ...v, [lang]: knows })); onJudge(lang, knows) }} />
      <div className="row wide"><button className="btn primary" onClick={() => onNext(!missed)}>다음 단어</button></div>
    </>
  )
}

function QuizTurn({ word, words, langs, from, to, onAnswer }: { word: Word; words: Word[]; langs: Lang[]; from: Lang; to: Lang; onAnswer: (ok: boolean) => void }) {
  const [options] = useState(() => choices(word, words, from, to))
  const [picked, setPicked] = useState<Word | null>(null)
  const correct = picked?.id === word.id
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (picked) next.current?.focus() }, [picked])
  useKeys((k) => {
    if (!picked && options[Number(k) - 1]) setPicked(options[Number(k) - 1])
    else if (picked && k === ' ') onAnswer(correct)
  })

  if (picked)
    return (
      <>
        <p className={`verdict ${correct ? 'right' : 'wrong'}`} role="status">
          {correct ? '맞았어요' : <>틀렸어요. 고른 답: <Term word={picked} lang={to} />{to !== 'ko' && picked.ko && ` (${picked.ko})`}</>}
        </p>
        <Sheet word={word} langs={langs} />
        <Trap word={word} />
        <div className="row wide"><button ref={next} className="btn primary" onClick={() => onAnswer(correct)}>다음</button></div>
      </>
    )
  return (
    <>
      <div className="question">
        <Term word={word} lang={from} />
        {canSpeak && <SpeakButton word={word} lang={from} />}
        <p>{LANG_NAME[to]}로 무엇일까요?</p>
      </div>
      <div className="options">
        {options.map((o) => (
          <button key={o.id} onClick={() => setPicked(o)}><Term word={o} lang={to} /></button>
        ))}
      </div>
    </>
  )
}

function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="chips">
        {options.map(([v, name]) => (
          <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{name}</button>
        ))}
      </div>
    </fieldset>
  )
}
