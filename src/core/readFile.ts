import { strFromU8, unzipSync } from 'fflate'
import type { Block, Line } from './importText'

export const ACCEPT = '.txt,.csv,.tsv,.md,.pptx,.docx,.xlsx'
const MAX_BYTES = 30 * 1024 * 1024
const MAX_XML_BYTES = 60 * 1024 * 1024

/** 사용자에게 그대로 보여 줄 수 있는 오류 */
export class FileProblem extends Error {}

export async function readBlocks(file: File): Promise<Block[]> {
  const ext = file.name.toLowerCase().match(/\.(\w+)$/)?.[1] ?? ''
  const modern: Record<string, string> = { ppt: 'pptx', doc: 'docx', xls: 'xlsx' }
  if (modern[ext]) throw new FileProblem(`.${ext}는 예전 형식이라 읽을 수 없어요. ${modern[ext]} 형식으로 다시 저장해서 올려 주세요.`)
  if (!ACCEPT.split(',').includes(`.${ext}`)) throw new FileProblem('읽을 수 없는 형식이에요. txt, csv, pptx, docx, xlsx 파일을 올려 주세요.')
  if (file.size > MAX_BYTES) throw new FileProblem('파일이 30MB를 넘어요. 사진을 빼거나 나눠서 올려 주세요.')

  const bytes = new Uint8Array(await file.arrayBuffer())
  if (ext === 'pptx') return numbered(open(bytes, /^ppt\/slides\/slide\d+\.xml$/)).map((doc) => linesOf(doc))
  if (ext === 'docx') return numbered(open(bytes, /^word\/document\.xml$/)).map((doc) => linesOf(doc))
  if (ext === 'xlsx') return sheets(open(bytes, /^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/))
  return [decode(bytes).split(/\r\n?|\n/).map((line) => [line])]
}

function decode(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // 윈도우 메모장이나 엑셀에서 저장한 옛 한글 파일
    return new TextDecoder('euc-kr').decode(bytes)
  }
}

function open(bytes: Uint8Array, wanted: RegExp): Map<string, Document> {
  let total = 0
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, { filter: (f) => wanted.test(f.name) && (total += f.originalSize) <= MAX_XML_BYTES })
  } catch {
    throw new FileProblem('파일을 열 수 없어요. 암호가 걸려 있거나 손상되지 않았는지 확인해 주세요.')
  }
  if (total > MAX_XML_BYTES) throw new FileProblem('파일에 담긴 내용이 너무 많아요. 나눠서 올려 주세요.')
  return new Map(Object.entries(files).map(([name, data]) => [name, new DOMParser().parseFromString(strFromU8(data), 'application/xml')]))
}

const numberIn = (name: string) => Number(name.match(/(\d+)\.xml$/)?.[1] ?? 0)
const numbered = (docs: Map<string, Document>) => [...docs].sort(([a], [b]) => numberIn(a) - numberIn(b)).map(([, doc]) => doc)

/** pptx와 docx는 문단(p), 표의 줄(tr)과 칸(tc)이라는 같은 이름을 쓴다. */
function linesOf(doc: Document): Line[] {
  const lines: Line[] = []
  const walk = (el: Element) => {
    if (el.localName === 'Fallback') return // 같은 글이 한 번 더 들어 있는 호환용 사본
    if (el.localName === 'tr') lines.push([...el.children].filter((c) => c.localName === 'tc').map((c) => textOf(c).replace(/\s+/g, ' ')))
    else if (el.localName === 'p') lines.push(...textOf(el).split('\n').map((t) => [t]))
    else for (const child of el.children) walk(child)
  }
  walk(doc.documentElement)
  return lines
}

function textOf(el: Element): string {
  if (el.localName === 't') return el.textContent ?? ''
  if (el.localName === 'tab') return '\t'
  if (el.localName === 'br') return '\n'
  // rt, rPh: 한자 위에 붙은 후리가나. 본문에 섞이면 안 된다.
  if (['Fallback', 'rt', 'rPh', 'pPr', 'rPr'].includes(el.localName)) return ''
  return [...el.children].map(textOf).join('') + (el.localName === 'p' ? ' ' : '')
}

function sheets(docs: Map<string, Document>): Block[] {
  const strings = docs.get('xl/sharedStrings.xml')
  const shared = strings ? [...strings.documentElement.children].map(textOf) : []
  docs.delete('xl/sharedStrings.xml')
  return numbered(docs).map((doc) =>
    [...doc.getElementsByTagNameNS('*', 'row')].map((row) => {
      const line: Line = []
      for (const c of row.children) {
        const letters = c.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
        const col = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : line.length
        const raw = [...c.children].find((x) => x.localName === 'v')?.textContent ?? ''
        line[col] = c.getAttribute('t') === 's' ? (shared[Number(raw)] ?? '') : c.getAttribute('t') === 'inlineStr' ? textOf(c) : raw
      }
      return Array.from(line, (x) => x ?? '')
    }),
  )
}
