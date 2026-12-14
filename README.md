# 할일 + 계획 관리

할 일(칸반) → 주간 계획 → 1년 목표를 연결하는 앱. 명세는 [docs/PRD.md](docs/PRD.md), [docs/PLAN.md](docs/PLAN.md).

## 실행

1. MongoDB를 준비합니다 (로컬 설치 또는 Atlas).
2. `.env.example`을 `.env.local`로 복사해 값을 채웁니다.

   | 변수 | 내용 |
   |------|------|
   | `MONGODB_URI` | MongoDB 접속 문자열 |
   | `SESSION_SECRET` | 32자 이상 임의 문자열 |
   | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub OAuth App 자격 증명 |
   | `NEXT_PUBLIC_BASE_URL` | 앱 주소. 예: `http://localhost:3000` |

   GitHub OAuth App의 Authorization callback URL은 `http://localhost:3000/api/auth/github/callback` 입니다.

3. `npm install` 후 `npm run dev` → http://localhost:3000

## 검증

```bash
npm run build
npm run lint
npm test        # 빌드가 먼저 필요. 메모리 MongoDB를 쓰며 첫 실행 때 바이너리를 내려받습니다.
```

MongoDB가 없다면 `node scripts/local-db.mjs`로 개발용 DB를 띄울 수 있습니다 (별도 터미널, 데이터는 `.localdb/`).
