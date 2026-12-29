import type { Lang } from './types'

const CODE: Record<Lang, string> = { ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', en: 'en-US' }

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, lang: Lang) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = CODE[lang]
  const voices = speechSynthesis.getVoices().map((v) => ({ v, code: v.lang.replace('_', '-') }))
  const voice = voices.find((x) => x.code === CODE[lang]) ?? voices.find((x) => x.code.startsWith(lang))
  if (voice) u.voice = voice.v
  u.rate = 0.9
  speechSynthesis.speak(u)
}
