import { useMemo, useState } from 'react'
import { isDuplicate, parseBlocks, type Block } from '../core/importText'
import { ACCEPT, FileProblem, readBlocks } from '../core/readFile'
import type { Word } from '../core/types'
import { langsOf } from '../core/word'
import { Term } from './Sheet'

export function ImportFile({ existing, onAdd }: { existing: Word[]; onAdd: (words: Word[]) => void }) {
  const [file, setFile] = useState<{ name: string; blocks: Block[] } | null>(null)
  const [problem, setProblem] = useState('')
  const [added, setAdded] = useState(0)
  const [over, setOver] = useState(false)

  const read = async (f: File | undefined) => {
    if (!f) return
    setProblem('')
    setAdded(0)
    setFile(null)
    try {
      setFile({ name: f.name, blocks: await readBlocks(f) })
    } catch (e) {
      setProblem(e instanceof FileProblem ? e.message : '파일을 읽지 못했어요. 다른 파일로 다시 해 보세요.')
    }
  }

  if (file)
    return (
      <Review
        name={file.name} blocks={file.blocks} existing={existing} onCancel={() => setFile(null)}
        onAdd={(words) => { onAdd(words); setAdded(words.length); setFile(null) }}
      />
    )
  return (
    <section className="import">
      <h1>파일로 추가</h1>
      {added > 0 && <p className="done" role="status">단어 {added}개를 추가했어요. <a href="#book">단어장에서 보기</a></p>}
      <label
        className={`drop ${over ? 'drop-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]) }}
      >
        <strong>파일 고르기</strong>
        <span>텍스트, PPT, 워드, 엑셀 (txt, csv, pptx, docx, xlsx)</span>
        <input type="file" accept={ACCEPT} onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <p className="hint">한 줄에 한 단어씩 적으면 언어를 알아서 나눠요. 예: <span className="sample">学生, がくせい, 학생, student</span></p>
    </section>
  )
}

function Review({ name, blocks, existing, onAdd, onCancel }: { name: string; blocks: Block[]; existing: Word[]; onAdd: (w: Word[]) => void; onCancel: () => void }) {
  const [hanAs, setHanAs] = useState<'ja' | 'zh'>('ja')
  const [theme, setTheme] = useState(name.replace(/\.\w+$/, '').slice(0, 20))
  const [off, setOff] = useState<Set<number>>(new Set())
  const result = useMemo(() => {
    const r = parseBlocks(blocks, hanAs, '')
    return { ...r, dup: r.words.map((w) => isDuplicate(w, existing)) }
  }, [blocks, hanAs, existing])
  const usable = result.words.filter((_, i) => !result.dup[i])
  const chosen = result.words.filter((_, i) => !result.dup[i] && !off.has(i))

  if (!result.words.length)
    return (
      <section className="import">
        <h1>단어를 찾지 못했어요</h1>
        <p>{name}에서 두 언어 이상 짝지어진 단어가 없었어요. 사진 속 글자는 읽을 수 없으니, 글자로 적힌 파일인지 확인해 주세요.</p>
        <button className="btn" onClick={onCancel}>다른 파일 고르기</button>
      </section>
    )
  return (
    <section className="import">
      <h1>{name}에서 단어 {result.words.length}개를 찾았어요</h1>
      {result.dup.some(Boolean) && <p>{result.words.length - usable.length}개는 이미 단어장에 있어서 뺐어요.</p>}
      {result.unsure > 0 && (
        <fieldset>
          <legend>{result.unsure}개는 한자만으로 일본어인지 중국어인지 알 수 없어요</legend>
          <div className="chips">
            <button type="button" aria-pressed={hanAs === 'ja'} onClick={() => setHanAs('ja')}>일본어로 넣기</button>
            <button type="button" aria-pressed={hanAs === 'zh'} onClick={() => setHanAs('zh')}>중국어로 넣기</button>
          </div>
        </fieldset>
      )}
      <label className="field"><span>주제</span><input value={theme} maxLength={20} onChange={(e) => setTheme(e.target.value)} /></label>
      <ul className="words review">
        {result.words.map((w, i) => result.dup[i] ? null : (
          <li key={i}>
            <label>
              <input type="checkbox" checked={!off.has(i)} onChange={() => setOff((s) => { const n = new Set(s); if (!n.delete(i)) n.add(i); return n })} />
              <span className="terms">
                {langsOf(w).map((l) => (
                  <span key={l}>
                    <Term word={w} lang={l} />
                    {l === 'ja' && w.kana && <small lang="ja">{w.kana}</small>}
                    {l === 'zh' && w.pinyin && <small>{w.pinyin}</small>}
                    {l === 'en' && w.ipa && <small className="reading-en">[{w.ipa}]</small>}
                  </span>
                ))}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {result.skipped.length > 0 && (
        <details>
          <summary>언어가 하나뿐이라 넣지 않은 줄 {result.skipped.length}개</summary>
          <ul>{result.skipped.slice(0, 100).map((s, i) => <li key={i}>{s}</li>)}</ul>
        </details>
      )}
      <div className="row bar">
        <button className="btn primary" disabled={!chosen.length} onClick={() => onAdd(chosen.map((w) => ({ ...w, theme: w.theme || theme.trim() || '내 단어' })))}>
          {chosen.length}개 추가
        </button>
        <button className="btn" onClick={onCancel}>취소</button>
      </div>
    </section>
  )
}
