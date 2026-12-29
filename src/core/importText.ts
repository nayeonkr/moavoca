import { leanOf } from './scripts'
import type { Lang, Word } from './types'
import { isUsable, newId } from './word'

/** 파일에서 읽은 한 줄. 표라면 칸마다 나뉘어 있고, 글이라면 한 칸이다. */
export type Line = string[]
/** 슬라이드 한 장, 빈 줄로 나뉜 문단, 시트 한 장처럼 함께 묶이는 줄들 */
export type Block = Line[]

type Kind = 'ja' | 'kana' | 'ko' | 'han' | 'pinyin' | 'en' | 'ipa'
type Field = 'ja' | 'kana' | 'ko' | 'zh' | 'pinyin' | 'en' | 'ipa' | 'theme' | 'trap'
type Draft = Partial<Record<Field, string>> & { unsure?: boolean }

export interface Imported {
  words: Word[]
  /** 한자만 있어서 일본어인지 중국어인지 정하지 못한 단어 수 */
  unsure: number
  /** 언어가 하나뿐이거나 읽지 못해 뺀 줄 */
  skipped: string[]
}

const HEADERS: Record<Field, RegExp> = {
  ja: /^(일본어|일어|japanese|日本語|日语)$/i,
  kana: /^(후리가나|히라가나|가나|요미가나|ふりがな|よみがな|kana|hiragana|furigana)$/i,
  ko: /^(한국어|한글|뜻|의미|korean|韓国語|韩语)$/i,
  zh: /^(중국어|중국어\s*간체|간체|chinese|中文|中国語|汉语)$/i,
  pinyin: /^(병음|한어병음|pinyin|拼音)$/i,
  en: /^(영어|english|英語|英语)$/i,
  ipa: /^(발음\s*기호|영어\s*발음|영어\s*발음\s*기호|ipa)$/i,
  theme: /^(주제|분류|단원|theme|category)$/i,
  trap: /^(메모|비고|memo|note)$/i,
}

const HAN = /\p{Script=Han}/u
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u
const HANGUL = /\p{Script=Hangul}/u
const LATIN = /\p{Script=Latin}/u
const TONE = /[āēīōūǖǎěǐǒǔǚǜǘ]/i
const SOFT_TONE = /[áéíóúàèìòùü]/i

/** 발음기호에만 나오는 글자. 병음에도 쓰는 ɑ, ɡ는 뺀다. */
const IPA = /[ˈˌəɪʊɛæɔʌɒɜɝɚʃʒθðŋɹɾːʧʤ]/
/** /frend/처럼 보통 글자뿐인 발음기호를, 빗금을 구분 기호로 쪼갠 뒤에도 알아보기 위한 표시 */
const IPA_MARK = '\uE000'
const bareIpa = (text: string) => text.replace(IPA_MARK, '').replace(/^\s*[/[]|[/\]]\s*$/g, '').trim()

export function kindOf(text: string): Kind | null {
  if (!HANGUL.test(text) && !HAN.test(text) && (text.startsWith(IPA_MARK) || IPA.test(text) || (/^\/[^/]+\/$/.test(text) && LATIN.test(text)))) return 'ipa'
  if (HANGUL.test(text)) return 'ko'
  if (KANA.test(text)) return HAN.test(text) ? 'ja' : 'kana'
  if (HAN.test(text)) return 'han'
  if (LATIN.test(text)) return TONE.test(text.normalize('NFC')) ? 'pinyin' : 'en'
  return null
}

/** “学生(がくせい)”처럼 괄호 안에 다른 글자가 있으면 두 칸으로 나눈다. */
function openParens(cell: string): string[] {
  // “apple /ˈæpl/”
  const ipa = cell.match(/^([A-Za-z][A-Za-z\s'’-]*?)\s+(\S*[/\uE000ˈˌəɪʊɛæɔʌɒɜɝɚʃʒθðŋɹɾː].*)$/)
  if (ipa && kindOf(ipa[2]) === 'ipa') return [ipa[1], ipa[2]]
  const m = cell.match(/^(.+?)\s*[（(［[【](.+?)[）)］\]】]$/)
  if (!m) return [cell]
  const [outer, inner] = [kindOf(m[1]), kindOf(m[2])]
  if (!outer || !inner || outer === inner) return [cell]
  // 학교(學校)의 한자는 한국어 표기일 뿐이라 쓰지 않는다.
  if (outer === 'ko' && inner === 'han') return [m[1]]
  return [m[1], m[2]]
}

function splitText(text: string): string[] {
  const line = text
    .replace(/^\s*(?:\d+\s*[.)]|[•·▪*-])\s+/, '')
    .replace(/(^|[\s,|;])\/([^/,|;\s][^/,|;]*)\/(?=$|[\s,|;])/g, (all, before, inside) => (kindOf(`/${inside}/`) === 'ipa' ? `${before}${IPA_MARK}${inside}` : all))
    .trim()
  if (/"/.test(line) && line.includes(',')) {
    return [...line.matchAll(/"((?:[^"]|"")*)"|([^,]+)/g)].map((m) => (m[1] ?? m[2]).replace(/""/g, '"').trim())
  }
  const cells = line.split(/\t|\s*[|,;/，、；／=]\s*|\s*[:：]\s*|\s+[-–—]\s+|\s{2,}/).filter(Boolean)
  if (cells.length > 1) return cells
  // “学生 학생 student”: 띄어쓰기뿐이면 글자 종류가 바뀌는 곳에서 나눈다.
  const runs: { kind: Kind | null; text: string }[] = []
  for (const token of line.split(/\s+/)) {
    const kind = kindOf(token)
    const last = runs.at(-1)
    if (last && (last.kind === kind || kind === null) && kind !== 'han') last.text += ` ${token}`
    else runs.push({ kind, text: token })
  }
  return runs.map((r) => r.text)
}

/** 표는 빈 칸도 자리를 지켜야 하므로 줄 전체가 빈 경우만 뺀다. */
const cellsOf = (line: Line) => (line.length > 1 ? line : splitText(line[0] ?? '')).map((c) => c.trim())

function headerOf(cells: string[]): (Field | null)[] | null {
  const map = cells.map((c) => (Object.keys(HEADERS) as Field[]).find((f) => HEADERS[f].test(c)) ?? null)
  const known = map.filter(Boolean)
  return known.length >= 2 && new Set(known).size === known.length ? map : null
}

function assign(cells: string[], hanAs: 'ja' | 'zh', draft: Draft = {}): Draft {
  const parts = cells.flatMap(openParens).map((text) => ({ text, kind: kindOf(text) }))
  const hasHan = parts.some((p) => p.kind === 'han')
  const add = (f: Field, text: string) => { draft[f] = draft[f] ? `${draft[f]}, ${text}` : text }
  const han: string[] = []
  const kana: string[] = []
  for (const { text, kind } of parts) {
    if (kind === 'han') han.push(text)
    else if (kind === 'kana') kana.push(text)
    else if (kind === 'ipa') draft.ipa ??= text
    else if (kind === 'en' && hasHan && SOFT_TONE.test(text)) add('pinyin', text)
    else if (kind) add(kind, text)
  }
  if (han.length >= 2 && !draft.ja) {
    const [a, b] = han
    const swap = leanOf(a) === 'zh' || (leanOf(b) === 'ja' && leanOf(a) === null)
    draft.ja = swap ? b : a
    draft.zh ??= swap ? a : b
  } else if (han.length) {
    const lean = draft.ja ? 'zh' : draft.zh ? 'ja' : kana.length ? 'ja' : draft.pinyin ? 'zh' : leanOf(han[0])
    draft[lean ?? hanAs] = han[0]
    if (!lean) draft.unsure = true
  }
  for (const k of kana) {
    if (!draft.ja) draft.ja = k
    else if (!draft.kana && HAN.test(draft.ja)) draft.kana = k
  }
  return draft
}

export function parseBlocks(blocks: Block[], hanAs: 'ja' | 'zh', theme: string): Imported {
  const words: Word[] = []
  const skipped: string[] = []
  let unsure = 0
  let header: (Field | null)[] | null = null

  const keep = (draft: Draft, source: string[]) => {
    const { unsure: guess, ...f } = draft
    const word: Word = {
      id: newId(), custom: true, hanja: '', zhT: '',
      ja: f.ja ?? '', kana: f.kana ?? '', ko: f.ko ?? '', zh: f.zh ?? '', pinyin: f.pinyin ?? '', en: f.en ?? '', ipa: bareIpa(f.ipa ?? ''),
      theme: f.theme || theme, trap: f.trap || undefined,
    }
    if (isUsable(word)) {
      words.push(word)
      if (guess) unsure++
    } else skipped.push(source.filter(Boolean).join(' '))
  }

  for (const block of blocks) {
    // 한 줄에 언어 하나씩 적힌 단어를 모으는 곳
    let loose: string[][] = []
    const flush = () => {
      let groups = group(loose)
      // 맨 위에 제목이 있으면 단어가 한 칸씩 밀린다. 첫 줄을 빼야 모양이 고르게 맞으면 제목으로 본다.
      const untitled = group(loose.slice(1))
      if (untitled.length >= 2 && isUniform(untitled) && !isUniform(groups)) {
        skipped.push(loose[0].join(' '))
        groups = untitled
      }
      for (const g of groups) keep(assign(g, hanAs), g)
      loose = []
    }
    for (const line of block) {
      const cells = cellsOf(line)
      if (!cells.some(Boolean)) { flush(); continue }
      const found = headerOf(cells)
      if (found) { flush(); header = found; continue }

      if (header && cells.length > 1) {
        flush()
        const draft: Draft = {}
        const rest: string[] = []
        cells.forEach((c, i) => {
          const field = header![i]
          if (field) draft[field] = c || undefined
          else if (['kana', 'pinyin', 'ipa'].includes(kindOf(c) ?? '')) rest.push(c) // ‘발음’처럼 이름이 모호한 열
        })
        keep(assign(rest, hanAs, draft), cells)
        continue
      }

      const kinds = kindsIn(cells)
      const meanings = new Set(kinds.map((k) => (k === 'kana' ? 'ja' : k === 'pinyin' ? 'han' : k === 'ipa' ? 'en' : k)).filter(Boolean))
      if (meanings.size >= 2 || kinds.filter((k) => k === 'han').length >= 2) {
        flush()
        keep(assign(cells, hanAs), cells)
      } else if (meanings.size) {
        loose.push(cells)
      }
    }
    flush()
  }
  return { words, unsure, skipped }
}

const kindsIn = (cells: string[]) => cells.flatMap(openParens).map(kindOf)
const isUniform = (groups: string[][]) => new Set(groups.map((g) => kindsIn(g).join())).size === 1

function group(lines: string[][]): string[][] {
  const groups: string[][] = []
  for (const cells of lines) {
    const last = groups.at(-1)
    if (last && !startsNewWord(last, kindsIn(cells)[0])) last.push(...cells)
    else groups.push([...cells])
  }
  return groups
}

/** 한 줄에 하나씩 적힌 목록에서, 이미 채운 칸이 또 나오면 다음 단어로 본다. */
function startsNewWord(pending: string[], next: Kind | null): boolean {
  if (!pending.length || !next) return false
  const kinds = kindsIn(pending)
  const origin = (k: Kind | null) => k === 'han' || k === 'ja' || k === 'kana'
  if (origin(next)) {
    const meaning = kinds.includes('ko') || kinds.includes('en')
    if (origin(kinds[0]) && meaning) return true
    return next !== 'han' ? kinds.includes(next) : kinds.filter((k) => k === 'han').length >= 2
  }
  return kinds.includes(next)
}

/** 이미 있는 단어인지. 양쪽에 다 적힌 언어가 둘 이상 같으면 같은 단어로 본다. */
export function isDuplicate(word: Word, existing: Word[]): boolean {
  const langs: Lang[] = ['ja', 'ko', 'zh', 'en']
  return existing.some((w) => langs.filter((l) => word[l] && word[l].toLowerCase() === w[l].toLowerCase()).length >= 2)
}
