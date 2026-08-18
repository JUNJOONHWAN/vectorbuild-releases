# 공항 지상조업 디지털 트윈 · Airport Ground Operations Twin

정적 오프라인 PWA입니다. 패키지 관리자, 빌드, CDN, 외부 글꼴/이미지, 네트워크 요청, 제3자 라이브러리가 없습니다. `index.html`을 브라우저에서 열거나 임의의 정적 서버로 제공하면 됩니다.

## 실행

- 로컬 파일: `index.html` 직접 열기 (서비스 워커는 `http`/`https`에서만 등록됩니다).
- 정적 서버 예: `python3 -m http.server 8080`
- 설치형 PWA: HTTPS(또는 localhost)에서 설치. 이후 오프라인으로 동작합니다.

## 공개 API (`window.AirportTwin`)

페이지 스크립트 로드 직후 사용할 수 있습니다.

```js
AirportTwin.simulate(input) // 순수·결정론, 부수효과 없음
AirportTwin.defaults
AirportTwin.presets.normal | .fog | .storm | .peak
```

### 입력 (범위는 sanitize 후 강제)

| 키 | 단위 | 범위 | 기본 |
| --- | --- | --- | --- |
| `arrivalsPerHour` | /h | 0–80 | 22 |
| `departuresPerHour` | /h | 0–80 | 22 |
| `visibilityKm` | km | 0.1–20 | 10 |
| `windSpeedKts` | kt | 0–60 | 8 |
| `runwayCapacityPerHour` | /h | 4–80 | 42 |
| `gateCount` | 개 | 4–48 | 18 |
| `groundCrews` | 팀 | 2–40 | 14 |
| `turnaroundEfficiencyPct` | % | 30–100 | 80 |
| `disruptionLevel` | 0–1 | 0–1 | 0.08 |
| `seed` | 정수 | 0–2³²−1 | 42 |

비유한 값·누락 키는 기본값으로 대체됩니다.

### 출력 (항상 유한)

| 키 | 단위 | 범위 |
| --- | --- | --- |
| `throughputPerHour` | 회/h | 0–160 |
| `avgTaxiDelayMin` | min | 0–60 |
| `avgTurnaroundMin` | min | 15–120 |
| `gateUtilizationPct` | % | 0–100 |
| `conflictRisk` | 0–1 | 0–1 |
| `missedConnections` | 건/h | 0–200 |
| `emissionsIndex` | 지수 | 0–100 |
| `recoveryMinutes` | min | 0–180 |
| `status` | 코드 | `nominal` \| `watch` \| `disrupted` \| `critical` |
| `explanations` | 문자열 배열 | 인과 설명 |

## 모형 가정 (단조성)

다른 입력을 고정했을 때:

- 시정이 낮아지면 유도 지연·상충 위험이 **개선되지 않습니다**.
- 활주로 용량이 낮아지면 처리량이 **증가하지 않습니다**.
- 조업 인력 또는 턴어라운드 효율이 높아지면 평균 턴어라운드가 **악화되지 않습니다**.
- 교란 수준이 높아지면 지연·상충 위험·회복시간이 **개선되지 않습니다**.
- `seed`는 시각 스케줄(콜사인·경로 위상)만 바꾸고, 같은 입력에는 항상 같은 KPI를 냅니다.

처리량은 `수요`, `시정·바람·교란으로 깎인 활주로 용량`, `게이트×턴어라운드`의 최솟값입니다. 턴어라운드는 기준 42분에 교란·시정·바람을 더하고 인력·효율로 나눕니다. 난수(`Math.random`)를 쓰지 않습니다.

## 화면 기능

- 2본 활주로, 유도로, 게이트, 항공기, 토잉/급유/수하물/케이터링/제빙 차량
- 도착·착륙·유도·주기·푸시백·이륙·활주로 점유·상충 경고
- 콜사인 검색 보드, 프리셋(정상/안개/뇌우/피크), 사건 주입
- 시작/일시정지/1분 스텝/초기화/배속
- A/B 스냅샷, 타임라인, JSON 내보내기, localStorage 저장·복원
- 한국어 우선, EN 전환, 키보드, `prefers-reduced-motion`

키보드: `Space` 시작/정지, `.` 1분, `R` 초기화, `/` 검색, `1–5` 배속.

## 오프라인

`service-worker.js`가 여섯 파일을 캐시합니다. 저장은 `localStorage` 키 `ago-twin-v1`만 사용하며 원격으로 전송하지 않습니다.

## 한계 (중요)

이것은 **교육·시연용 장난감 모형**입니다.

- 실제 ATC, A-SMGCS, 안전관리시스템, 운항통제, 제빙 의사결정에 쓰지 마십시오.
- 기상은 시정·풍속 스칼라뿐입니다. 윈드시어, RVR 복수 지점, 활주로 제동상태를 모사하지 않습니다.
- 항공기 분리, 충돌 회피, 비상절차를 계산하지 않습니다. 상충 표시는 시각적 경고일 뿐입니다.
- 배기가스 지수는 유도 지연에 비례한 상대 점수이며 인증 배출량이 아닙니다.
- 놓친 연결은 지연·교란의 대리 지표이며 PNR/최소연결시간을 쓰지 않습니다.

## 파일

`index.html` · `styles.css` · `app.js` · `manifest.webmanifest` · `service-worker.js` · `README.md`
