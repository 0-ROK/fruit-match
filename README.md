# 과일 짝꿍 찾기

유초등부 아이들이 태블릿에서 혼자 하는 과일 카드 뒤집기 게임입니다. TypeScript + Vite, 외부 런타임 라이브러리 없음.

## 실행

```bash
npm install
npm run dev      # 개발 서버
npm test         # 게임 규칙 단위 테스트
npm run build    # 타입 검사 후 dist/ 에 정적 파일 생성
npm run build:artifact  # 공유 링크용 한 파일 페이지 → artifact/fruit-match.html
```

## 배포

`main` 브랜치에 올리면 GitHub Actions(`.github/workflows/deploy.yml`)가 테스트·빌드 후 GitHub Pages에 배포합니다.

- 게임 주소: https://0-rok.github.io/fruit-match/

`dist/` 폴더는 상대 경로로 빌드되므로 다른 정적 호스팅에 올려도 그대로 열립니다.

## 구조

| 파일 | 내용 |
| --- | --- |
| `src/config.ts` | 판 크기별 짝·미션 수·암기 시간·제한 시간, 점수 모드, 특수 카드 |
| `src/game.ts` | 규칙 엔진. `tick(dt)`로만 시간이 흘러 테스트할 수 있음 |
| `src/fruits.ts` | 과일 18종 + 별·벌레 SVG 그림 |
| `src/ui/*.ts` | 홈 · 설정 · 플레이 · 결과 화면 |
| `src/feedback.ts` | 효과음(Web Audio 합성)과 진동 |
| `src/storage.ts` | 설정과 최고 기록을 기기에만 저장 |
| `tests/game.test.ts` | 기획서 규칙 검증 |

규칙 숫자를 바꾸려면 `src/config.ts`만 고치면 됩니다.
