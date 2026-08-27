# VectorBuild 19a · macOS Qwen 실측과 MCP 구조·토큰 효율 보고서

작성일: 2026-08-27 (KST)  
대상 릴리스: `v1.2.0-vectorbuild.19a`  
소스 커밋: `0f437b4298d7efd94e6a3d78a9f44c1bc5e1e5af`

## 결론

VectorBuild가 전체 실행과 최종 판정을 소유하고, Ossature와 Scalar는 서로
다른 국소 기능만 제공하는 현재 구조가 맞다. 두 MCP는 설치에 포함하되 새
설치 기본값은 `OFF/OFF`다.

- Ossature는 **처음부터 요구사항을 작고 검증 가능한 구현 단위로 만드는
  spec compiler**다. 다중 파일 작업의 계획 오류와 큰 단발 생성을 줄이는 데
  적합하다.
- Scalar는 **이미 만들어진 전체 결과를 새 맥락에서 다시 평가해 누락,
  모순, 품질 역행을 찾는 review ledger**다. 품질 보험의 성격이 강하고 비용도
  크다.
- VectorBuild는 모델, 작업 실행, Vector Memory, 최종 회귀검증, immutable
  Receipt를 소유한다. 전역 `NEXT/DONE`은 TodoGate만 결정한다.
- 제품 벤치에서 Ossature 단독은 가장 좋은 품질/비용 균형을 보였다. Scalar는
  더 깊은 재검토를 제공했지만 항상 독립 점수를 높이지는 않았다.
- 로컬 Qwen 27B 맥 실측에서는 두 MCP 모두 실제 호출되고 결과가 저장됐다.
  다만 둘 다 ON인 첫 실행에서 Qwen이 완료된 계획을 다시 생성해 작업 상태를
  초기화했고 입력 토큰이 크게 증가했다. 이는 MCP 호환 실패가 아니라 현재
  agent 운용 규칙이 막아야 할 재계획 비용이다.

## 권한과 데이터 흐름

```text
사용자가 VectorBuild에서 선택한 모델
            │
            ├──────── main / task / subagent
            │                    │
            │                    ▼
            │          코드 생성·수정·도구 호출
            │
            └──────── Scalar evaluator
                         같은 선택 모델, 별도 모델 고정 없음

Human intent
    │
    ▼
VectorBuild ── retrieval/evidence ── Vector Memory
    │
    ├── optional: Ossature MCP
    │       SMD/AMD/VMD validate → audit → small plan/unit → local verify/fix
    │       전역 반복·DONE 권한 없음
    │
    ├── optional: Scalar MCP
    │       frozen rubric → score/gap/backdrift → ledger evidence
    │       전역 반복·DONE 권한 없음
    │
    ├── final regression / browser / API verification
    ├── immutable Receipt
    └── TodoGate ── NEXT 또는 DONE의 유일한 전역 결정자
```

### canonical state

| 영역 | canonical source | 금지되는 중복 권한 |
|---|---|---|
| 요구사항·구조·검증 명세 | Ossature SMD/AMD/VMD | MCP 내부의 별도 숨은 제품 명세 |
| 검색·과거 증거 | Vector Memory | 소스 또는 최종 판정 대체 |
| Scalar 평가 이력 | Scalar frozen rubric와 SQLite ledger | 최종 제품 점수·DONE 판정 대체 |
| 최종 증거 | VectorBuild immutable Receipt | MCP의 자체 성공 메시지로 대체 |
| 계속/완료 | TodoGate | Ossature/Scalar 자체 global loop |

Ossature의 plan과 trace는 SMD/AMD/VMD에서 파생되는 실행 상태다. Scalar의
DB는 평가 원장이다. 둘 다 새로운 제품 요구사항의 canonical source가 아니다.

## macOS에서 실행한 최종 19a Qwen canary

### 공통 조건

| 항목 | 실측 조건 |
|---|---|
| 실행 호스트 | macOS arm64 |
| 설치물 | 최종 macOS 릴리스 archive를 격리 설치 |
| 설치 버전 | `grok v1.2.0-vectorbuild.19a (0f437b42)` |
| 선택 모델 | `Qwen3.8-27B-NVFP4` |
| 모델 경로 | 사용자의 OpenAI-compatible SGLang 경로 |
| reasoning effort | low |
| Vector Mode | ON |
| CLI turn cap | 없음 |
| Scalar/Ossature 기본값 | 새 설치는 둘 다 OFF; canary 홈에서만 명시적으로 ON |

이 canary는 Linux에서 실행하지 않았다. Linux arm64와 Windows x86_64는
동일 소스에서 맥으로 생산 빌드하고 archive/manifest/checksum 정적 검증만
했다.

### Scalar 단독

| 관측값 | 결과 |
|---|---:|
| 실행 구간 | 498.478초 |
| main inference calls | 40 |
| main 입력 토큰 합 | 1,101,356 |
| main 출력 토큰 합 | 16,154 |
| 완료된 Scalar evaluator calls | 3 |
| evaluator 입력 토큰 합 | 16,837 |
| evaluator 출력 토큰 합 | 2,603 |
| 완료된 provider 호출 합계 | 입력 1,118,193 / 출력 18,757 |
| MCP handshake | 69ms, 7 tools |
| Scalar ledger | project 1 / round 1 / score 3 |
| root scores | 95.0 / 99.3333 / 90.6667 |
| 최종 앱 검증 | `PASS: 42 assertions` |

첫 verifier는 42개 중 2개가 실패했고, 같은 Qwen 작업 흐름이 코드를 수정한
뒤 42/42를 통과했다. Scalar evaluator의 세 완료 응답은 reasoning token 0으로
각각 1,090, 853, 660 output token을 사용했다. `score unavailable`이나
`output grant exhausted`는 성공 경로에서 발생하지 않았다.

이 결과는 SQLite 권한 문제가 이전 실패의 주원인이 아니었다는 증거다. 이전
경로에서는 Qwen이 bounded output grant를 reasoning에 소진해 JSON score를
내지 못했다. 19a는 Scalar의 Chat Completions 평가 요청에만
`chat_template_kwargs={"enable_thinking":false}`를 넣는다. 선택 모델은 바꾸지
않으며 Responses API 경로도 바꾸지 않는다.

### Scalar + Ossature 동시 ON

| 관측값 | 첫 실행 | 닫기 실행 | 합계 |
|---|---:|---:|---:|
| 실행 구간 | 약 600.038초 | 96.091초 | 약 696.129초 |
| main inference calls | 89 | 11 | 100 |
| main 입력 토큰 합 | 5,347,502 | 190,038 | 5,537,540 |
| main 출력 토큰 합 | 15,332 | 2,534 | 17,866 |
| 완료된 Scalar evaluator | 0 | 1 | 1 |
| evaluator 입력/출력 | 0 / 0 | 5,662 / 720 | 5,662 / 720 |
| 완료된 provider 호출 합계 |  |  | 입력 5,543,202 / 출력 18,586 |

- 첫 handshake: Scalar 74ms/7 tools, Ossature 100ms/10 tools.
- 닫기 실행 handshake: Scalar 39ms, Ossature 52ms.
- Qwen이 canonical SMD/AMD/VMD를 만들었다. 초기 VMD 오류가 tool error로
  드러났고 Qwen이 수정한 뒤 SMD 1/AMD 1/VMD 1, warning 0으로 deterministic
  validation을 통과했다.
- 첫 계획은 작은 unit으로 진행돼 6개가 닫혔지만, 모델이 이후 plan을 다시
  생성해 파생 상태를 pending으로 초기화했다. 첫 실행은 이 반복을 더 키우지
  않도록 중단했다.
- 닫기 실행은 재계획하지 않고 validate/coverage와 최종 verifier를 수행했다.
  앱은 `VERIFY PASS`, Scalar 원장은 project 1/round 1/score 4를 기록했다.
- 최종 독립 재실행에서 Scalar 단독 앱은 42/42, both-on 앱은 `VERIFY PASS`였다.

이 합계는 완결된 동일 과제 성능 벤치가 아니다. 첫 실행을 proof boundary에서
중단하고 닫기 실행을 추가했으며, 양쪽 prompt도 동일하지 않다. 따라서 Scalar
단독보다 입력이 약 5배였다는 값을 MCP 자체 오버헤드나 제품 승률로 해석하면
안 된다. 확인된 병목은 **같은 긴 대화를 매 turn 다시 입력한 상태에서 Qwen이
이미 진행한 Ossature plan을 재생성한 것**이다.

## 제품 벤치가 보여 준 토큰 효율

아래 값은 macOS Qwen canary가 아니라 기존 Luna 5.6 low 단일-prompt 제품
벤치다. 모델·과제·adapter 시점이 같은 행끼리만 비교한다.

### 50점 Assignment Studio 4조건

| 조건 | 독립 점수 | 시간 | 턴 | 입력 토큰 | cache read |
|---|---:|---:|---:|---:|---:|
| 둘 다 OFF | 46/50 | 305.89초 | 35 | 114,130 | 380,928 |
| Ossature만 ON | 49/50 | 152.51초 | 56 | 204,555 | 645,632 |
| Scalar만 ON | 49/50 | 294.46초 | 52 | 350,820 | 653,056 |
| 둘 다 ON | 49/50 | 234.85초 | 63 | 265,136 | 1,377,792 |

같은 49점끼리 보면 Ossature 단독은 Scalar 단독보다 시간 48.2%, 입력 토큰
41.7%가 적었다. 둘 다 ON은 Scalar 단독보다 시간 20.2%, 입력 토큰 24.4%를
줄였지만 Ossature 단독보다 시간 54.0%, 입력 29.6%가 늘었다. 둘 다 OFF의
낮은 입력량은 효율 승리가 아니다. 생성된 `app.js` 문법 오류 때문에 일부 UI가
렌더링되지 않아 독립 점수가 46점이었다.

### 100점 Airport Twin 4조건

| 조건 | 공식 점수 | 시간 | 턴 | 입력 토큰 | 출력 토큰 | cache read |
|---|---:|---:|---:|---:|---:|---:|
| 둘 다 OFF | 81 | 287.950초 | 19 | 63,365 | 7,737 | 260,096 |
| Ossature만 ON | 83 | 301.040초 | 32 | 123,578 | 14,156 | 780,544 |
| Scalar만 ON | 83 | 2,147.141초 | 306 | 5,139,975 | 59,795 | 12,451,072 |
| 둘 다 ON | 83 | 1,271.474초 | 165 | 1,792,173 | 46,325 | 8,246,784 |

둘 다 ON은 Scalar 단독과 같은 공식 83점에서 시간 40.8%, 턴 46.1%, 입력
토큰 65.1%를 줄였다. 이 결과는 Ossature의 구조화가 Scalar의 탐색 공간을
압축할 수 있음을 보여 준다. 그러나 Ossature 단독도 같은 공식 83점이었고,
코드의 세부 결함 유형은 조건마다 달랐다. 한 번의 점수만으로 “둘 다가 항상
최고”라고 할 수 없다.

### 작은 unit 정책의 비용

| Ossature 정책 | 독립 점수 | 시간 | 입력 토큰 | cache read |
|---|---:|---:|---:|---:|
| v0.2 component unit | 46/50 | 154.01초 | 109,794 | 532,736 |
| v0.3 한 파일·명시적 contract unit | 49/50 | 184.78초 | 269,304 | 1,061,120 |

작은 unit은 한 번의 실행에서 토큰을 절약하지 않았다. 시간은 20.0%, 입력은
145.3% 늘었지만 실제 JavaScript runtime 실패를 피하고 점수를 46에서 49로
올렸다. 즉 장점은 “unit orchestration 자체가 싸다”가 아니라 **실패 위치를
좁히고 수정 범위를 한 파일/소수 contract로 제한해 큰 재생성의 위험을
낮춘다**는 것이다. 로컬 모델에서는 unit 수를 무조건 늘리는 대신 파일 경계,
의존성, 검증 가능성을 기준으로 최소한만 나눠야 한다.

### 순차 Ossature → Scalar 실측

| 단계 | 시간 | 턴 | 입력 토큰 | 출력 토큰 | cache read |
|---|---:|---:|---:|---:|---:|
| Ossature first | 340.889초 | 48 | 253,558 | 14,502 | 972,032 |
| Scalar second | 538.600초 | 68 | 450,984 | 14,188 | 2,184,448 |
| 합계 | 879.489초 | 116 | 704,542 | 28,690 | 3,156,480 |

과거 Airport Scalar 단독 대비 시간 59.0%, 턴 62.1%, 입력 86.3%가 감소했고,
동시 both-on 대비 시간 30.8%, 턴 29.7%, 입력 60.7%가 감소했다. 1차에서
발견된 1,024개 경계 조합 중 512개 실패는 2차 후 0개가 됐다. 그러나 독립
최종 점수는 82였고 reset/control 동기화, 접근성 label, touch target 결함이
남았다. Scalar 자기점수 92.5~99는 독립 제품 점수를 대체하지 못했다.

## 운용 판단

### 기본값

`Scalar OFF / Ossature OFF`를 유지한다. 간단한 단일 파일 수정까지 항상 두
MCP를 켜면 context와 review 경계만 늘어날 수 있다.

### 권장 선택

| 작업 성격 | 권장 |
|---|---|
| 작고 명확한 단일 수정 | 둘 다 OFF, VectorBuild 최종 검증 |
| spec-driven 다중 파일 앱/기능 | Ossature ON |
| 회귀 비용이 크거나 완료 기준이 불명확 | Ossature first → Scalar second |
| frozen rubric 기반 추세/역행 기록이 핵심 | Scalar ON |
| 둘 다 ON | 고위험 작업의 명시적 선택; 상시 기본값 아님 |

완벽에 가까워지는 반복은 `Ossature → Scalar → VectorBuild 독립 검증 →
Receipt → TodoGate`다. TodoGate가 `NEXT`일 때만 검증된 잔여 실패를
SMD/AMD/VMD acceptance criteria에 반영하고 같은 순서를 반복한다. Scalar
자기점수나 Ossature unit 완료 수만으로 `DONE`을 선언하지 않는다.

## 19a 이후의 명확한 최적화 지점

1. 이미 열린 Ossature plan의 spec digest와 완료 unit이 유효하면 agent가
   `plan`을 다시 호출하지 않도록 한다.
2. plan 재생성은 spec digest 변경 또는 명시적 invalidation 때만 허용하고,
   완료 상태를 조용히 pending으로 덮어쓰지 않는다.
3. `get_context`는 해당 unit의 파일, contract, 실패 evidence만 반환해 긴 전체
   대화 재입력을 줄인다.
4. Scalar는 TodoGate의 실제 내부 continuation에서만 실행하고, frozen rubric과
   canonical revision이 일치할 때만 안전한 평가 cache를 재사용한다.
5. Scalar ledger 쓰기는 비동기화하더라도 다음 판단 전에 commit 완료를
   확인해야 한다. 점수 없이 TodoGate가 진행하거나 Receipt가 확정되면 안 된다.

## 측정 한계

- Luna 표의 각 조건은 한 번의 model-started run이다. 시간과 토큰은 실측값이나
  평균·분산은 아니다.
- 서로 다른 과제, 모델, adapter/policy 버전의 행을 합쳐 평균내지 않았다.
- macOS Qwen both-on은 호환성과 실제 도구 사용을 확인하기 위한 canary다.
  재계획 반복을 포함하며 완결된 동등조건 벤치가 아니다.
- main 토큰과 Scalar evaluator 토큰은 별도 세션으로 계측한 뒤 표에서 합계를
  명시했다. 중단 시점에 시작만 되고 완료되지 않은 provider 요청은 합계에서
  제외했다.
- Linux/Windows 실행 성능을 이 보고서에서 주장하지 않는다.

## 근거 파일

- `Airport_Twin_Luna_Low_4Way_Full_Result_Audit_20260827.html`
- `LUNA_LOW_AIRPORT_TWIN_FOUR_WAY_RESULT_AUDIT_20260827.ko.md`
- VectorBuild/Ossature/Scalar 전체 벤치 HTML과 immutable benchmark receipts
- 최종 macOS 설치의 VectorBuild unified/debug log, Ossature trace/plan,
  Scalar SQLite ledger, 두 앱의 독립 Node verifier 결과

