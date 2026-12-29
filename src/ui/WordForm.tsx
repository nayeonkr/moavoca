import { useState, type FormEvent } from 'react'
import type { Word } from '../core/types'
import { isUsable, newId } from '../core/word'

const FIELDS = [
  ['ja', '일본어', 'ja', ''],
  ['kana', '후리가나', 'ja', ''],
  ['zh', '중국어', 'zh-Hans', ''],
  ['pinyin', '병음', 'zh-Latn', ''],
  ['en', '영어', 'en', ''],
  ['ipa', '영어 발음기호', 'en', ''],
  ['ko', '한국어', 'ko', ''],
  ['theme', '주제', 'ko', '비워 두면 ‘내 단어’에 들어가요'],
  ['trap', '메모', 'ko', '헷갈리는 점을 적으면 ‘헷갈리는 단어’에 모여요'],
] as const
type Field = (typeof FIELDS)[number][0]

const EMPTY = Object.fromEntries(FIELDS.map(([k]) => [k, ''])) as Record<Field, string>

export function WordForm({ initial, onSave, onCancel }: { initial: Word | null; onSave: (w: Word) => void; onCancel?: () => void }) {
  const [v, setV] = useState<Record<Field, string>>({ ...EMPTY, ...initial, trap: initial?.trap ?? '' })
  const [problem, setProblem] = useState(false)

  const build = (): Word => {
    const t = Object.fromEntries(Object.entries(v).filter(([k]) => k in EMPTY).map(([k, s]) => [k, s.trim().normalize('NFC')])) as Record<Field, string>
    return {
      ...t, theme: t.theme || '내 단어', ipa: t.ipa.replace(/^[/[]|[/\]]$/g, ''), trap: t.trap || undefined, custom: true,
      id: initial?.id ?? newId(),
      hanja: initial?.hanja ?? '', zhT: initial?.zh === t.zh ? initial.zhT : '',
    }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const word = build()
    if (isUsable(word)) onSave(word)
    else setProblem(true)
  }

  return (
      <form className="form" onSubmit={submit}>
        <h1>{initial ? '단어 수정' : '하나씩 추가'}</h1>
        <p className="full">일본어, 한국어, 중국어, 영어 중 두 가지 이상 적어 주세요.</p>
        {FIELDS.map(([k, label, lang, hint]) => (
          <label key={k} className={k === 'trap' ? 'full' : undefined}>
            <span>{label}</span>
            <input
              lang={lang} value={v[k]} maxLength={k === 'trap' ? 200 : 40} autoComplete="off" autoCapitalize="none"
              onChange={(e) => { setV({ ...v, [k]: e.target.value }); setProblem(false) }}
            />
            {hint && <small>{hint}</small>}
          </label>
        ))}
        {problem && <p className="full problem" role="alert">아직 언어가 두 가지가 안 돼요. 하나 더 적어 주세요.</p>}
        <div className="row full">
          <button className="btn primary">{initial ? '수정 저장' : '단어장에 추가'}</button>
          {onCancel && <button type="button" className="btn" onClick={onCancel}>취소</button>}
        </div>
      </form>
  )
}
