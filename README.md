# moavoca

일본어, 한국어, 중국어, 영어 단어를 한눈에 비교하고 외우는 웹앱.

```bash
npm install
npm run dev      # 개발 서버
npm test         # 테스트
npm run build    # dist/ 에 배포용 파일 생성
```

- `src/data/words.ts`: 기본 단어. 한 줄에 단어 하나씩 추가한다.
- `src/core/`: 화면과 무관한 로직 (복습 간격, 저장, 발음, 파일에서 단어 읽기). 앱으로 옮길 때 재사용한다.
- `src/ui/`: 화면.
- `src/sw.js`: 오프라인 지원. 개발 서버에서는 꺼져 있고 빌드 결과에서만 동작한다.
- `src/designs.css`, `public/designs.html`: 디자인 후보와 비교 화면. 하나를 고르면 지운다.
