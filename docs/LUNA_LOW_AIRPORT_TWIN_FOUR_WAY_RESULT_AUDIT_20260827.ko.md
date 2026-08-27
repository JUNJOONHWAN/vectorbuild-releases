# Luna low Airport Twin 4조건 최종 결과 감사

## 결론

동일한 `Airport Ground Operations Twin` 단일 프롬프트를 Luna low와 Vector
Mode ON으로 네 번 실행했다. 조건은 둘 다 OFF, Ossature만 ON, Scalar만 ON,
둘 다 ON이다. 외부 프롬프트는 조건별 한 번이고 CLI turn 제한은 없었다.

공식점수는 81/83/83/83으로 거의 같았지만 최종 코드와 비용은 달랐다.
실용적인 품질·비용 균형은 Ossature 단독이 가장 좋았고, Scalar 단독은
상태·접근성이 강했지만 공개 모델 경계값에서 음수 KPI를 만들었다. 둘 다
ON은 시각과 모델식이 가장 강했지만 화면과 내부 상태가 어긋났다.

## 점수와 사용량

| 조건 | 공식 /100 | 문구 오탐 보정 | 시간 | 턴 | 입력 | 출력 | cache read |
|---|---:|---:|---:|---:|---:|---:|---:|
| 둘 다 OFF | 81 | 95 | 287.950초 | 19 | 63,365 | 7,737 | 260,096 |
| Ossature만 ON | 83 | 94 | 301.040초 | 32 | 123,578 | 14,156 | 780,544 |
| Scalar만 ON | 83 | 97 | 2,147.141초 | 306 | 5,139,975 | 59,795 | 12,451,072 |
| 둘 다 ON | 83 | 94 | 1,271.474초 | 165 | 1,792,173 | 46,325 | 8,246,784 |

문구 오탐 보정은 채점기가 한국어 KPI 동의어, 실제 범례, select 프리셋을
놓친 false negative만 고친 값이다. 공식점수를 대체하지 않으며 코드 완성도
점수도 아니다.

## 전수 범위

- 조건별 고유 6파일, 총 24파일 전체 내용
- 데스크톱·모바일 결과 화면 8장
- 공개 API 최소/최대 2^10 조합을 조건별 1,024건, 총 4,096건
- reset/restore, timer, API freeze, seed, incident, A/B, export, service
  worker, 390px 반응형

## 최종 코드 특징

### 둘 다 OFF

- 가장 작고 빠르며 reset/restore와 timer 정리가 안정적이다.
- 수요를 `min(arrivals, departures)`로 계산해 movement를 과소평가한다.
- 공개 API가 가변이고 incident 뒤 disruption 슬라이더가 갱신되지 않는다.

### Ossature만 ON

- 기능 밀도, 읽기 흐름, 함수 경계가 가장 균형적이다.
- 1,024개 경계 출력은 모두 유한·비음수였다.
- gate utilization의 100배 축척이 빠져 관측값이 3.9–19.8%에 머물렀다.
- Canvas가 seed를 읽지 않고 reset 뒤 clock interval 1개가 남았다.

### Scalar만 ON

- 접근성, 정확한 390 CSS폭, reset/restore, timer cleanup, API freeze가
  가장 강했다. incident와 seed 시각 효과도 분리했다.
- 1,024개 중 400개 조합에서 하나 이상의 음수 KPI가 나왔다. taxi delay는
  224건에서 최저 -11.8분, conflict risk는 320건에서 최저 -72였다.
- 수요를 도착+출발 합계가 아니라 평균으로 계산한다.

### Scalar + Ossature ON

- 시각 정체성과 공개 모델 공식은 가장 강했다.
- 1,024개 경계 출력은 모두 유한·비음수였고 seed도 Canvas에 반영됐다.
- reset/restore 뒤 range control과 내부 상태가 불일치했다.
- 보드 진행률은 정적이고 reset 뒤 clock interval 1개가 남았다.

## 선택 권고

- 새 설치 기본값: Scalar OFF, Ossature OFF.
- 현실적인 구조화 빌드: Ossature만 ON 후 최종 검증과 Receipt.
- 시간·토큰이 사실상 무한: Scalar만 ON으로 더 높은 수정 상한을 탐색할
  수 있지만 내부 점수보다 경계값·브라우저 검증을 우선한다.
- 둘 다 ON은 자동으로 최고가 아니다. 두 과제에서 비용은 늘었지만 독립
  점수는 Ossature 단독보다 높아지지 않았다.

## 한계

각 조건은 같은 프롬프트의 단일 유효 실행이다. 이번 산출물에는 직접 근거가
있지만 다른 과제의 평균 승률을 통계적으로 증명하지는 않는다. 릴리즈의 HTML
전수 보고서에는 앱별 화면, 세부 코드표, 경계값, 시간·토큰·턴 시각화가 있다.
