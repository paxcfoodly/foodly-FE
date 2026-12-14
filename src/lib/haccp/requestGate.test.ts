import { describe, it, expect } from 'vitest';
import { createRequestGate } from './requestGate';

// protects: 수신 모니터링 자동 갱신 — 조용한 갱신이 겹치지 않고, 늦게 도착한 옛 응답이 최신 화면을 덮지 않음
// fails_when: 이전 요청 응답이 필터 변경 후 결과를 덮어쓰거나, 응답 대기 중 자동 갱신이 요청을 쌓으면
// no_claim: 화면 깜박임 자체는 브라우저 수동 확인
describe('createRequestGate', () => {
  it('마지막에 시작한 요청만 화면에 반영', () => {
    const g = createRequestGate();
    const a = g.begin(false)!;
    const b = g.begin(false)!;
    expect(g.isLatest(a)).toBe(false);
    expect(g.isLatest(b)).toBe(true);
  });

  it('요청 진행 중이면 조용한(자동) 갱신은 건너뜀', () => {
    const g = createRequestGate();
    const a = g.begin(false)!;
    expect(g.begin(true)).toBeNull();
    g.end(a);
    expect(g.begin(true)).not.toBeNull();
  });

  it('사용자 조작(필터·페이지·버튼)은 진행 중이어도 새로 요청하고 이전 응답은 무시', () => {
    const g = createRequestGate();
    const auto = g.begin(true)!;
    const user = g.begin(false)!;
    expect(g.isLatest(auto)).toBe(false);
    g.end(auto);
    expect(g.begin(true)).toBeNull(); // 사용자 요청이 아직 진행 중
    g.end(user);
    expect(g.begin(true)).not.toBeNull();
  });
});
