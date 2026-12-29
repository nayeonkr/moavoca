import type { Lang, Word } from './types'

export interface Card {
  box: number
  due: number
  /** 외운 단어로 기록한 시각. 아니면 없음 */
  known?: number
}
/** 같은 단어라도 언어마다 따로 기록한다. 열쇠는 keyOf로 만든다. */
export type Progress = Record<string, Card>
export const keyOf = (id: string, lang: Lang) => `${id}#${lang}`
export const cardOf = (progress: Progress, id: string, lang: Lang): Card | undefined => progress[keyOf(id, lang)]

const MIN = 60_000
const DAY = 24 * 60 * MIN
/** 상자 번호별 다음 복습까지의 간격. 틀리면 0번으로 돌아간다. */
const INTERVALS = [10 * MIN, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY]
/** 퀴즈만 풀어도 이 상자까지 오르면 외운 단어로 기록한다. */
const KNOWN_BOX = 3
export const isKnown = (card: Card | undefined) => !!card?.known

export function grade(card: Card | undefined, correct: boolean, now: number): Card {
  if (!correct) return { box: 0, due: now + INTERVALS[0] }
  // 아직 복습할 때가 아니면 맞혀도 간격을 늘리지 않는다.
  // (방금 틀린 단어를 곧바로 맞힌 경우와 미리 복습한 경우)
  if (card && card.due > now) return card
  const box = Math.min((card?.box ?? 0) + 1, INTERVALS.length - 1)
  return { box, due: now + INTERVALS[box] }
}

/** 퀴즈 결과. 틀리면 외운 단어에서 빠진다. */
export function gradeQuiz(card: Card | undefined, correct: boolean, now: number): Card {
  const next = grade(card, correct, now)
  return correct ? { ...next, known: card?.known ?? (next.box >= KNOWN_BOX ? now : undefined) } : next
}

/** ‘알겠어요 / 모르겠어요’. 처음 안다고 한 시각을 기록한다. */
export function mark(card: Card | undefined, knows: boolean, now: number): Card {
  const next = grade(card, knows, now)
  return knows ? { ...next, known: card?.known ?? now } : next
}

/** 주어진 언어들 가운데 가장 먼저 돌아오는 복습 시각. 아직 본 적 없으면 undefined */
export function dueOf(word: Word, progress: Progress, langs: Lang[]): number | undefined {
  const times = langs.flatMap((l) => (word[l] ? (cardOf(progress, word.id, l)?.due ?? []) : []))
  return times.length ? Math.min(...times) : undefined
}

/** 복습할 단어 → 새 단어 순으로 고르고, 둘 다 없으면 곧 돌아올 단어를 미리 꺼낸다. */
export function buildSession(words: Word[], progress: Progress, langs: Lang[], now: number, size = 10, random = Math.random): Word[] {
  const at = new Map(words.map((w) => [w, dueOf(w, progress, langs)]))
  const seen = words.filter((w) => at.get(w) !== undefined).sort((a, b) => at.get(a)! - at.get(b)!)
  const due = seen.filter((w) => at.get(w)! <= now)
  const fresh = shuffle(words.filter((w) => at.get(w) === undefined), random)
  const picked = [...due, ...fresh].slice(0, size)
  return picked.length ? picked : seen.slice(0, size)
}

export function shuffle<T>(items: T[], random = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 정답 하나와 오답 최대 셋. 오답은 같은 주제에서 먼저 고르고, 표기가 겹치는 것은 뺀다. */
export function choices(word: Word, all: Word[], from: Lang, to: Lang, random = Math.random): Word[] {
  const texts = new Set([word[to]])
  const wrong: Word[] = []
  const pool = shuffle(all.filter((w) => w.id !== word.id && w[to] && w[from] !== word[from]), random)
  for (const w of [...pool.filter((w) => w.theme === word.theme), ...pool]) {
    if (wrong.length === 3) break
    if (texts.has(w[to])) continue
    texts.add(w[to])
    wrong.push(w)
  }
  return shuffle([word, ...wrong], random)
}
