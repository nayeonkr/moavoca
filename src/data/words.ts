import type { Word } from '../core/types'

// [일본어, 후리가나, 한국어, 한자, 간체, 병음, 번체(같으면 ''), 영어, 주의할 점?]
type Row = [string, string, string, string, string, string, string, string, string?]

const THEMES: Record<string, Row[]> = {
  학교: [
    ['学生', 'がくせい', '학생', '學生', '学生', 'xuésheng', '學生', 'student'],
    ['学校', 'がっこう', '학교', '學校', '学校', 'xuéxiào', '學校', 'school'],
    ['先生', 'せんせい', '선생님', '先生', '老师', 'lǎoshī', '老師', 'teacher', '중국어 先生(xiānsheng)은 ‘~ 씨’나 ‘남편’이라는 뜻이에요.'],
    ['教室', 'きょうしつ', '교실', '教室', '教室', 'jiàoshì', '', 'classroom'],
    ['図書館', 'としょかん', '도서관', '圖書館', '图书馆', 'túshūguǎn', '圖書館', 'library'],
    ['宿題', 'しゅくだい', '숙제', '宿題', '作业', 'zuòyè', '作業', 'homework', '일본어 作業(さぎょう)는 숙제가 아니라 ‘작업’이에요.'],
    ['試験', 'しけん', '시험', '試驗', '考试', 'kǎoshì', '考試', 'exam', '중국어 试验(shìyàn)은 ‘실험, 테스트’에 가까워요.'],
    ['質問', 'しつもん', '질문', '質問', '问题', 'wèntí', '問題', 'question', '중국어 质问(zhìwèn)은 ‘따져 묻다’라는 뜻이에요.'],
    ['辞書', 'じしょ', '사전', '辭典', '词典', 'cídiǎn', '詞典', 'dictionary'],
    ['卒業', 'そつぎょう', '졸업', '卒業', '毕业', 'bìyè', '畢業', 'graduation'],
    ['勉強', 'べんきょう', '공부', '工夫', '学习', 'xuéxí', '學習', 'study', '중국어 勉强(miǎnqiǎng)은 ‘억지로’, 일본어 工夫(くふう)는 ‘궁리’라는 뜻이에요.'],
  ],
  일상: [
    ['時間', 'じかん', '시간', '時間', '时间', 'shíjiān', '時間', 'time'],
    ['電話', 'でんわ', '전화', '電話', '电话', 'diànhuà', '電話', 'telephone'],
    ['約束', 'やくそく', '약속', '約束', '约定', 'yuēdìng', '約定', 'promise', '중국어 约束(yuēshù)는 ‘구속, 제한’이라는 뜻이에요.'],
    ['家族', 'かぞく', '가족', '家族', '家人', 'jiārén', '', 'family', '중국어 家族(jiāzú)는 친척까지 아우르는 ‘가문’에 가까워요.'],
    ['友達', 'ともだち', '친구', '親舊', '朋友', 'péngyou', '', 'friend'],
    ['天気', 'てんき', '날씨', '', '天气', 'tiānqì', '天氣', 'weather'],
    ['写真', 'しゃしん', '사진', '寫眞', '照片', 'zhàopiàn', '', 'photo'],
    ['新聞', 'しんぶん', '신문', '新聞', '报纸', 'bàozhǐ', '報紙', 'newspaper', '중국어 新闻(xīnwén)은 종이 신문이 아니라 ‘뉴스’예요.'],
    ['手紙', 'てがみ', '편지', '便紙', '信', 'xìn', '', 'letter', '중국어 手纸(shǒuzhǐ)는 ‘화장지’예요.'],
    ['運動', 'うんどう', '운동', '運動', '运动', 'yùndòng', '運動', 'exercise'],
    ['掃除', 'そうじ', '청소', '清掃', '打扫', 'dǎsǎo', '打掃', 'cleaning'],
    ['洗濯', 'せんたく', '빨래', '', '洗衣服', 'xǐ yīfu', '', 'laundry'],
  ],
  음식: [
    ['食堂', 'しょくどう', '식당', '食堂', '餐厅', 'cāntīng', '餐廳', 'restaurant', '중국어 食堂(shítáng)은 학교나 회사의 ‘구내식당’이에요.'],
    ['水', 'みず', '물', '', '水', 'shuǐ', '', 'water'],
    ['お茶', 'おちゃ', '차', '茶', '茶', 'chá', '', 'tea'],
    ['牛乳', 'ぎゅうにゅう', '우유', '牛乳', '牛奶', 'niúnǎi', '', 'milk'],
    ['果物', 'くだもの', '과일', '', '水果', 'shuǐguǒ', '', 'fruit'],
    ['野菜', 'やさい', '채소', '菜蔬', '蔬菜', 'shūcài', '', 'vegetable'],
    ['料理', 'りょうり', '요리', '料理', '烹饪', 'pēngrèn', '烹飪', 'cooking', '중국어 料理(liàolǐ)는 본래 ‘일을 처리하다’라는 뜻이에요.'],
    ['注文', 'ちゅうもん', '주문', '注文', '点菜', 'diǎncài', '點菜', 'ordering food'],
    ['味', 'あじ', '맛', '', '味道', 'wèidao', '', 'taste'],
    ['塩', 'しお', '소금', '', '盐', 'yán', '鹽', 'salt'],
  ],
  여행: [
    ['旅行', 'りょこう', '여행', '旅行', '旅行', 'lǚxíng', '', 'travel'],
    ['空港', 'くうこう', '공항', '空港', '机场', 'jīchǎng', '機場', 'airport'],
    ['飛行機', 'ひこうき', '비행기', '飛行機', '飞机', 'fēijī', '飛機', 'airplane'],
    ['駅', 'えき', '역', '驛', '车站', 'chēzhàn', '車站', 'station'],
    ['地下鉄', 'ちかてつ', '지하철', '地下鐵', '地铁', 'dìtiě', '地鐵', 'subway'],
    ['自動車', 'じどうしゃ', '자동차', '自動車', '汽车', 'qìchē', '汽車', 'car', '한국어 기차(汽車)와 일본어 汽車(きしゃ)는 자동차가 아니라 ‘열차’예요.'],
    ['切符', 'きっぷ', '표', '票', '票', 'piào', '', 'ticket'],
    ['地図', 'ちず', '지도', '地圖', '地图', 'dìtú', '地圖', 'map'],
    ['予約', 'よやく', '예약', '豫約', '预约', 'yùyuē', '預約', 'reservation'],
    ['荷物', 'にもつ', '짐', '', '行李', 'xíngli', '', 'luggage'],
    ['入口', 'いりぐち', '입구', '入口', '入口', 'rùkǒu', '', 'entrance'],
  ],
  마음: [
    ['感謝', 'かんしゃ', '감사', '感謝', '感谢', 'gǎnxiè', '感謝', 'gratitude'],
    ['幸福', 'こうふく', '행복', '幸福', '幸福', 'xìngfú', '', 'happiness'],
    ['心配', 'しんぱい', '걱정', '', '担心', 'dānxīn', '擔心', 'worry'],
    ['安心', 'あんしん', '안심', '安心', '放心', 'fàngxīn', '', 'relief'],
    ['記憶', 'きおく', '기억', '記憶', '记忆', 'jìyì', '記憶', 'memory'],
    ['希望', 'きぼう', '희망', '希望', '希望', 'xīwàng', '', 'hope'],
    ['感動', 'かんどう', '감동', '感動', '感动', 'gǎndòng', '感動', 'being moved'],
    ['緊張', 'きんちょう', '긴장', '緊張', '紧张', 'jǐnzhāng', '緊張', 'nervousness'],
    ['愛', 'あい', '사랑', '', '爱', 'ài', '愛', 'love'],
    ['恋人', 'こいびと', '애인', '愛人', '恋人', 'liànrén', '戀人', 'sweetheart', '일본어 愛人(あいじん)은 ‘불륜 상대’, 중국어 爱人(àiren)은 ‘배우자’를 뜻해요.'],
    ['娘', 'むすめ', '딸', '', '女儿', 'nǚ’ér', '女兒', 'daughter', '중국어 娘(niáng)은 딸이 아니라 ‘어머니’예요.'],
    ['大丈夫', 'だいじょうぶ', '괜찮아요', '', '没关系', 'méi guānxi', '沒關係', 'it’s okay', '중국어 大丈夫(dàzhàngfu)는 ‘사내대장부’, 丈夫(zhàngfu)는 ‘남편’이에요.'],
  ],
  사회: [
    ['会社', 'かいしゃ', '회사', '會社', '公司', 'gōngsī', '', 'company'],
    ['会議', 'かいぎ', '회의', '會議', '会议', 'huìyì', '會議', 'meeting'],
    ['社会', 'しゃかい', '사회', '社會', '社会', 'shèhuì', '社會', 'society'],
    ['経済', 'けいざい', '경제', '經濟', '经济', 'jīngjì', '經濟', 'economy'],
    ['文化', 'ぶんか', '문화', '文化', '文化', 'wénhuà', '', 'culture'],
    ['歴史', 'れきし', '역사', '歷史', '历史', 'lìshǐ', '歷史', 'history'],
    ['準備', 'じゅんび', '준비', '準備', '准备', 'zhǔnbèi', '準備', 'preparation'],
    ['世界', 'せかい', '세계', '世界', '世界', 'shìjiè', '', 'world'],
    ['国', 'くに', '나라', '', '国家', 'guójiā', '國家', 'country'],
    ['法律', 'ほうりつ', '법률', '法律', '法律', 'fǎlǜ', '', 'law'],
    ['自由', 'じゆう', '자유', '自由', '自由', 'zìyóu', '', 'freedom'],
  ],
}

// 영어 발음기호 (미국식)
const IPA: Record<string, string> = {
  student: 'ˈstuːdnt', school: 'skuːl', teacher: 'ˈtiːtʃər', classroom: 'ˈklæsruːm', library: 'ˈlaɪbreri', homework: 'ˈhoʊmwɜːrk',
  exam: 'ɪɡˈzæm', question: 'ˈkwestʃən', dictionary: 'ˈdɪkʃəneri', graduation: 'ˌɡrædʒuˈeɪʃn', study: 'ˈstʌdi',
  time: 'taɪm', telephone: 'ˈtelɪfoʊn', promise: 'ˈprɑːmɪs', family: 'ˈfæməli', friend: 'frend', weather: 'ˈweðər', photo: 'ˈfoʊtoʊ',
  newspaper: 'ˈnuːzpeɪpər', letter: 'ˈletər', exercise: 'ˈeksərsaɪz', cleaning: 'ˈkliːnɪŋ', laundry: 'ˈlɔːndri',
  restaurant: 'ˈrestərɑːnt', water: 'ˈwɔːtər', tea: 'tiː', milk: 'mɪlk', fruit: 'fruːt', vegetable: 'ˈvedʒtəbl', cooking: 'ˈkʊkɪŋ',
  'ordering food': 'ˈɔːrdərɪŋ fuːd', taste: 'teɪst', salt: 'sɔːlt',
  travel: 'ˈtrævl', airport: 'ˈerpɔːrt', airplane: 'ˈerpleɪn', station: 'ˈsteɪʃn', subway: 'ˈsʌbweɪ', car: 'kɑːr', ticket: 'ˈtɪkɪt',
  map: 'mæp', reservation: 'ˌrezərˈveɪʃn', luggage: 'ˈlʌɡɪdʒ', entrance: 'ˈentrəns',
  gratitude: 'ˈɡrætɪtuːd', happiness: 'ˈhæpinəs', worry: 'ˈwɜːri', relief: 'rɪˈliːf', memory: 'ˈmeməri', hope: 'hoʊp',
  'being moved': 'ˈbiːɪŋ muːvd', nervousness: 'ˈnɜːrvəsnəs', love: 'lʌv', sweetheart: 'ˈswiːthɑːrt', daughter: 'ˈdɔːtər', 'it’s okay': 'ɪts oʊˈkeɪ',
  company: 'ˈkʌmpəni', meeting: 'ˈmiːtɪŋ', society: 'səˈsaɪəti', economy: 'ɪˈkɑːnəmi', culture: 'ˈkʌltʃər', history: 'ˈhɪstəri',
  preparation: 'ˌprepəˈreɪʃn', world: 'wɜːrld', country: 'ˈkʌntri', law: 'lɔː', freedom: 'ˈfriːdəm',
}

export const BASE_THEMES = Object.keys(THEMES)

// id는 학습 기록의 열쇠이므로, 이미 공개한 단어의 ja와 en은 바꾸지 않는다.
export const BASE_WORDS: Word[] = Object.entries(THEMES).flatMap(([theme, rows]) =>
  rows.map(([ja, kana, ko, hanja, zh, pinyin, zhT, en, trap]) => ({
    id: `${ja}:${en}`, theme, ja, kana, ko, hanja, zh, pinyin, zhT, en, ipa: IPA[en] ?? '', trap,
  })),
)
