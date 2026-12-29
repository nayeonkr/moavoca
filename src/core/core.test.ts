import { describe, expect, test } from 'vitest'
import { BASE_WORDS } from '../data/words'
import { isDuplicate, parseBlocks, type Block } from './importText'
import { leanOf } from './scripts'
import { cleanLayout, DEFAULT_LAYOUT, moveLang, showableIn, toggleLang, viewOf, visibleLangs } from './layout'
import { buildSession, choices, grade, gradeQuiz, isKnown, keyOf, mark } from './srs'
import type { Word } from './types'
import { allParts, coveredFor, matches, partsOf } from './word'

const word = (ja: string) => BASE_WORDS.find((w) => w.ja === ja)!

describe('기본 단어', () => {
  test('id가 겹치지 않고 빈칸이 없다', () => {
    expect(new Set(BASE_WORDS.map((w) => w.id)).size).toBe(BASE_WORDS.length)
    for (const w of BASE_WORDS) for (const k of ['ja', 'kana', 'ko', 'zh', 'pinyin', 'en', 'ipa'] as const) expect(w[k], w.id).toBeTruthy()
  })
})

test('한자와 발음이 따로 있을 때만 둘로 나뉜다', () => {
  expect(partsOf(word('学生'), 'ja')).toEqual(['ja', 'kana'])
  expect(partsOf(word('学生'), 'zh')).toEqual(['zh', 'pinyin'])
  expect(partsOf({ ...word('学生'), ja: 'パン', kana: 'パン' }, 'ja')).toEqual(['ja'])
  expect(partsOf({ ...word('学生'), zh: '' }, 'zh')).toEqual([])
})

test('항상 보기로 고른 것만 열려 있다', () => {
  expect([...coveredFor(word('学生'), ['ja'])]).toEqual(['kana', 'ko', 'zh', 'pinyin', 'en', 'ipa'])
  expect([...coveredFor(word('学生'), [])]).toHaveLength(7)
  expect([...coveredFor({ ...word('学生'), ja: 'パン', kana: '' }, ['kana'])]).not.toContain('ja')
})

describe('언어 선택과 배치', () => {
  test('숨겨도 순서를 기억하고, 마지막 하나는 숨기지 않는다', () => {
    let l = moveLang(DEFAULT_LAYOUT, 'en', -1)
    expect(l.order).toEqual(['ja', 'ko', 'en', 'zh'])
    l = toggleLang(l, 'en')
    expect(visibleLangs(l)).toEqual(['ja', 'ko', 'zh'])
    expect(visibleLangs(toggleLang(l, 'en'))).toEqual(['ja', 'ko', 'en', 'zh'])
    const one = toggleLang(toggleLang(l, 'ko'), 'zh')
    expect(toggleLang(one, 'ja')).toEqual(one)
    expect(moveLang(l, 'ja', -1)).toBe(l)
  })
  test('숨긴 언어는 글자도 발음도 남지 않는다', () => {
    const v = viewOf(word('学生'), ['zh', 'ja'])
    expect(allParts(v)).toEqual(['ja', 'kana', 'zh', 'pinyin'])
    expect(showableIn(['zh', 'ko'])).toEqual(['zh', 'pinyin', 'ko'])
  })
  test('깨진 설정을 고쳐서 읽는다', () => {
    expect(cleanLayout(undefined)).toEqual(DEFAULT_LAYOUT)
    expect(cleanLayout({ order: ['en', 'en', 'xx'] as never, hidden: ['ja', 'ko', 'zh', 'en'] })).toEqual({ order: ['en', 'ja', 'ko', 'zh'], hidden: [] })
  })
})

test('성조 없는 병음과 한글로 검색된다', () => {
  expect(matches(word('学生'), 'xuesheng')).toBe(true)
  expect(matches(word('旅行'), 'luxing')).toBe(true)
  expect(matches(word('学生'), '학생')).toBe(true)
  expect(matches(word('学生'), '도서')).toBe(false)
})

describe('복습 간격', () => {
  const DAY = 86_400_000
  test('제때 맞히면 간격이 늘고 틀리면 처음으로 돌아간다', () => {
    const a = grade(undefined, true, 0)
    expect(a).toEqual({ box: 1, due: DAY })
    const b = grade(a, true, DAY)
    expect(b).toEqual({ box: 2, due: 4 * DAY })
    expect(grade(b, false, 4 * DAY).box).toBe(0)
  })
  test('방금 틀린 단어를 바로 맞혀도 승급하지 않는다', () => {
    const missed = grade(undefined, false, 0)
    expect(grade(missed, true, 1000)).toEqual(missed)
  })
  test('복습할 단어, 새 단어, 미리 복습 순으로 고른다', () => {
    const ws = BASE_WORDS.slice(0, 3)
    const p = { [keyOf(ws[2].id, 'ja')]: { box: 1, due: 5 }, [keyOf(ws[0].id, 'ja')]: { box: 1, due: 500 } }
    expect(buildSession(ws, p, ['ja', 'zh'], 10).map((w) => w.id)).toEqual([ws[2].id, ws[1].id])
    const later = Object.fromEntries(ws.map((w, i) => [keyOf(w.id, 'ja'), { box: 1, due: 100 - i }]))
    expect(buildSession(ws, later, ['ja'], 10)[0].id).toBe(ws[2].id)
    // 중국어 퀴즈에서는 일본어 기록만 있는 단어도 새 단어다.
    expect(buildSession(ws, p, ['zh'], 10)).toHaveLength(3)
  })
})

describe('외운 단어 기록', () => {
  test('알겠어요를 누르면 처음 누른 시각으로 기록되고, 모르겠어요를 누르면 빠진다', () => {
    const a = mark(undefined, true, 100)
    expect(a.known).toBe(100)
    expect(mark(a, true, 200).known).toBe(100)
    expect(isKnown(mark(a, false, 300))).toBe(false)
  })
  test('퀴즈를 틀리면 빠지고, 한 번 맞힌 것만으로는 기록되지 않는다', () => {
    expect(isKnown(gradeQuiz(mark(undefined, true, 100), false, 200))).toBe(false)
    expect(isKnown(gradeQuiz(undefined, true, 100))).toBe(false)
    expect(isKnown(gradeQuiz({ box: 2, due: 50 }, true, 100))).toBe(true)
  })
})

test('퀴즈 보기는 네 개이고 서로 다르며 정답을 포함한다', () => {
  for (const w of BASE_WORDS) for (const to of ['ja', 'ko', 'zh', 'en'] as const) {
    const c = choices(w, BASE_WORDS, to === 'ko' ? 'ja' : 'ko', to)
    expect(new Set(c.map((x) => x[to])).size).toBe(4)
    expect(c).toContain(w)
  }
})

test('기본 단어의 일본어와 중국어를 반대로 판단하지 않는다', () => {
  for (const w of BASE_WORDS) {
    expect(leanOf(w.ja), w.ja).not.toBe('zh')
    expect(leanOf(w.zh), w.zh).not.toBe('ja')
  }
})

describe('파일 내용 읽기', () => {
  const brief = (w: Word) => [w.ja, w.kana, w.ko, w.zh, w.pinyin, w.en].join('|')
  const parse = (blocks: Block[], hanAs: 'ja' | 'zh' = 'ja') => {
    const r = parseBlocks(blocks, hanAs, '내 단어')
    return { ...r, words: r.words.map(brief) }
  }
  const text = (s: string): Block[] => [s.split('\n').map((l) => [l])]

  test('구분 기호가 달라도 한 줄에서 언어를 알아본다', () => {
    const want = '図書館|としょかん|도서관|图书馆|túshūguǎn|library'
    for (const line of [
      '図書館, としょかん, 도서관, 图书馆, túshūguǎn, library',
      'library\t도서관\t図書館\tとしょかん\t图书馆\ttúshūguǎn',
      '1. 図書館(としょかん) / 图书馆(túshūguǎn) / 도서관 / library',
      '図書館 としょかん 도서관 图书馆 túshūguǎn library',
      '도서관 - 图书馆 [túshūguǎn] - 図書館 [としょかん] - library',
    ]) expect(parse(text(line)).words, line).toEqual([want])
  })
  test('기본 단어를 표로 넣으면 그대로 돌아온다', () => {
    const rows = BASE_WORDS.map((w) => [w.ja, w.kana, w.ko, w.zh, w.pinyin, w.en])
    expect(parse([[['일본어', '후리가나', '한국어', '중국어', '병음', '영어'], ...rows]]).words).toEqual(BASE_WORDS.map(brief))
    expect(parse([rows]).words).toEqual(BASE_WORDS.map(brief))
  })
  test('두 언어만 있어도 되고, 빈 칸과 모호한 열 이름을 견딘다', () => {
    expect(parse(text('사과, apple')).words).toEqual(['||사과|||apple'])
    expect(parse([[['중국어', '발음', '뜻'], ['苹果', 'píngguǒ', '사과'], ['水', '', '물']]]).words).toEqual(['||사과|苹果|píngguǒ|', '||물|水||'])
  })
  test('한 줄에 하나씩 적힌 슬라이드를 단어로 묶는다', () => {
    expect(parse([[['学生'], ['がくせい'], ['학생'], ['student']], [['한국어 수업']], [['学校'], ['학교'], ['先生'], ['선생님']]])).toMatchObject({
      words: ['学生|がくせい|학생|||student', '学校||학교|||', '先生||선생님|||'],
      skipped: ['한국어 수업'],
    })
  })
  test('한자만으로 알 수 없으면 고른 언어로 넣고 몇 개인지 센다', () => {
    expect(parse(text('学生 학생'), 'zh')).toMatchObject({ words: ['||학생|学生||'], unsure: 1 })
    expect(parse(text('时间 시간'), 'ja')).toMatchObject({ words: ['||시간|时间||'], unsure: 0 })
  })
  test('목록 맨 위의 제목 때문에 단어가 밀리지 않는다', () => {
    expect(parse(text('단어 정리\n海\nうみ\n바다\nsea\n山\nやま\n산\nmountain'))).toMatchObject({
      words: ['海|うみ|바다|||sea', '山|やま|산|||mountain'], skipped: ['단어 정리'],
    })
  })
  test('발음이 함께 있으면 발음을 보고 언어를 정한다', () => {
    expect(parse([[['猫'], ['ねこ'], ['고양이']]]).words).toEqual(['猫|ねこ|고양이|||'])
    expect(parse(text('山 shān 산')).words).toEqual(['||산|山|shān|'])
  })
  test('영어 발음기호를 알아본다', () => {
    const ipa = (s: string) => parseBlocks(text(s), 'ja', '').words.map((w) => [w.en, w.ipa, w.ko, w.ja].join('|'))
    for (const line of ['friend /frend/ 친구', 'friend, /frend/, 친구', '친구 | friend [ˈfrend]', 'friend\t/frend/\t친구']) {
      expect(ipa(line).map((x) => x.replace('ˈ', '')), line).toEqual(['friend|frend|친구|'])
    }
    expect(ipa('영어,발음기호,뜻\napple,/ˈæpl/,사과\nmap,mæp,지도')).toEqual(['apple|ˈæpl|사과|', 'map|mæp|지도|'])
    expect(ipa('友達 / 친구 / friend')).toEqual(['friend||친구|友達'])
    expect(ipa('friend\n/frend/\n친구\nmap\n/mæp/\n지도')).toEqual(['friend|frend|친구|', 'map|mæp|지도|'])
  })
  test('이미 있는 단어를 알아본다', () => {
    const [a, b] = parseBlocks(text('学生, 학생\n사과, apple'), 'ja', 'x').words
    expect(isDuplicate(a, BASE_WORDS)).toBe(true)
    expect(isDuplicate(b, BASE_WORDS)).toBe(false)
  })
})
