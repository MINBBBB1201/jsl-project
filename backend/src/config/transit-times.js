/**
 * 운송모드별 표준 소요일 테이블
 *
 * ⚠️ source 를 반드시 확인하세요.
 *   - "company-profile" : 회사소개서에 명시된 실측값
 *   - "estimate"        : 업계 평균 기반 추정치. 검증된 값이 아닙니다.
 *
 * TODO: 실제 배송 이력 데이터를 확보하면 모드별 실측 중앙값/p90 으로 교체할 것.
 *       그 전까지 이 값으로 산출된 지연 판정은 참고 지표로만 사용해야 합니다.
 *
 * days 는 집하(shippedAt)부터 도착까지의 달력일 기준입니다.
 */

const TRANSIT_TIMES = {
  AIR: { days: 4, source: "estimate", label: "항공" },
  SEA: { days: 18, source: "estimate", label: "해상" },
  SEA_AIR: { days: 10, source: "estimate", label: "해상-항공 복합" },
  TRUCK_DOMESTIC: { days: 3, source: "estimate", label: "육상(국내)" },
  TRUCK_CROSSBORDER: { days: 5, source: "estimate", label: "육상(국경통과)" },
  RAIL: { days: 20, source: "estimate", label: "철도" },
  // 회사소개서 실측: 한국(ICN) → 유럽 5~7일 door-to-door → 중앙값 6일
  EXPRESS: { days: 6, source: "company-profile", label: "특송" },
};

const TRANSPORT_MODES = Object.freeze(Object.keys(TRANSIT_TIMES));

/** 진짜 운송모드 코드인지. 사용자 입력으로 TRANSIT_TIMES[...] 를 찾기 전에 쓴다. */
const isTransportMode = (code) => TRANSPORT_MODES.includes(code);

// 기본 내보내기는 운송모드 표 그 자체다(calculateDelayRisk 등이 그대로 받는다). 이름 붙은 내보내기를
// 같은 객체에 그냥 덧붙이면 Object.keys/entries 에 "TRANSIT_TIMES"·"TRANSPORT_MODES"가 운송모드처럼
// 섞인다(엑셀 업로드에서 "TRANSIT_TIMES"가 운송모드로 통과해 500 이 났다). 열거되지 않게 붙이고 얼린다.
for (const [name, value] of Object.entries({ TRANSIT_TIMES, TRANSPORT_MODES, isTransportMode })) {
  Object.defineProperty(TRANSIT_TIMES, name, { value, enumerable: false });
}
Object.freeze(TRANSIT_TIMES);

module.exports = TRANSIT_TIMES;
