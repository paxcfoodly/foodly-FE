/**
 * 수신 모니터링 조회 요청 관리 — 자동 갱신(조용한 요청)과 사용자 조작 요청이 섞일 때
 * ① 진행 중인 요청이 있으면 자동 갱신은 건너뛰고 ② 마지막에 시작한 요청의 응답만 화면에 반영한다.
 */
export function createRequestGate() {
  let latest = 0;
  const inFlight = new Set<number>();
  return {
    /** 요청 시작. silent(자동 갱신)인데 진행 중 요청이 있으면 null */
    begin(silent: boolean): number | null {
      if (silent && inFlight.size > 0) return null;
      latest += 1;
      inFlight.add(latest);
      return latest;
    },
    end(id: number) {
      inFlight.delete(id);
    },
    isLatest(id: number) {
      return id === latest;
    },
  };
}
