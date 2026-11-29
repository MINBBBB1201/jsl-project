const TRANSIT_TIMES = require("../src/config/transit-times");
const { TRANSPORT_MODES, isTransportMode } = require("../src/config/transit-times");

describe("transit-times 내보내기", () => {
  test("열거하면 운송모드 7개만 나온다(이름 붙은 내보내기가 섞이지 않는다)", () => {
    expect(Object.keys(TRANSIT_TIMES)).toEqual(TRANSPORT_MODES);
    expect(TRANSPORT_MODES).toHaveLength(7);
    for (const info of Object.values(TRANSIT_TIMES)) expect(typeof info.label).toBe("string");
  });

  test("기존 방식의 이름 붙은 내보내기도 그대로 쓸 수 있다", () => {
    expect(require("../src/config/transit-times").TRANSIT_TIMES).toBe(TRANSIT_TIMES);
    expect(TRANSIT_TIMES.SEA.days).toBeGreaterThan(0);
  });

  test("isTransportMode 는 운송모드 코드만 참", () => {
    expect(isTransportMode("SEA")).toBe(true);
    for (const bad of ["TRANSIT_TIMES", "TRANSPORT_MODES", "constructor", "toString", "", undefined]) {
      expect(isTransportMode(bad)).toBe(false);
    }
  });

  test("얼려 있어 실수로 바꿀 수 없다", () => {
    expect(Object.isFrozen(TRANSIT_TIMES)).toBe(true);
  });
});
