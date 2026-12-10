import { describe, it, expect } from 'vitest';
import { agentConnection, formatAgo, mapStatusTag, sendStatusTag } from './monitoring';

const NOW = new Date('2026-12-14T10:00:00+09:00');
const ago = (sec: number) => new Date(NOW.getTime() - sec * 1000).toISOString();

// protects: 수신 모니터링 화면의 판정 규칙 — 에이전트 연결 상태, 경과 시간 표기, 상태 라벨
// fails_when: 끊긴 에이전트가 연결됨으로 보이거나, 사용중지·미접속이 구분되지 않거나, 라벨이 바뀌면
// no_claim: 화면 렌더·자동 새로고침은 브라우저 수동 확인
describe('agentConnection', () => {
  it('사용중지면 다른 값과 무관하게 DISABLED', () => {
    expect(agentConnection({ use_yn: 'N', last_seen_dt: ago(5) }, NOW).status).toBe('DISABLED');
  });

  it('한 번도 신호가 없으면 NEVER', () => {
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: null }, NOW).status).toBe('NEVER');
  });

  it('2분 이내 ONLINE, 10분 이내 DELAYED, 그 이후 OFFLINE (경계 포함)', () => {
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(120) }, NOW).status).toBe('ONLINE');
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(121) }, NOW).status).toBe('DELAYED');
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(600) }, NOW).status).toBe('DELAYED');
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(601) }, NOW).status).toBe('OFFLINE');
  });

  it('서버 시계가 약간 앞서 미래 시각이어도 ONLINE', () => {
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(-30) }, NOW).status).toBe('ONLINE');
  });

  it('상태별 한글 라벨과 색', () => {
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(5) }, NOW)).toMatchObject({ label: '연결됨', color: 'green' });
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(300) }, NOW)).toMatchObject({ label: '지연', color: 'yellow' });
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: ago(3600) }, NOW)).toMatchObject({ label: '끊김', color: 'red' });
    expect(agentConnection({ use_yn: 'Y', last_seen_dt: null }, NOW)).toMatchObject({ label: '미접속', color: 'gray' });
    expect(agentConnection({ use_yn: 'N', last_seen_dt: null }, NOW)).toMatchObject({ label: '사용중지', color: 'gray' });
  });
});

describe('formatAgo', () => {
  it('값이 없으면 -', () => {
    expect(formatAgo(null, NOW)).toBe('-');
    expect(formatAgo('not-a-date', NOW)).toBe('-');
  });

  it('10초 미만·미래는 방금 전', () => {
    expect(formatAgo(ago(3), NOW)).toBe('방금 전');
    expect(formatAgo(ago(-20), NOW)).toBe('방금 전');
  });

  it('초·분·시간·일 단위', () => {
    expect(formatAgo(ago(45), NOW)).toBe('45초 전');
    expect(formatAgo(ago(150), NOW)).toBe('2분 전');
    expect(formatAgo(ago(7200), NOW)).toBe('2시간 전');
    expect(formatAgo(ago(3 * 86400), NOW)).toBe('3일 전');
  });
});

describe('상태 라벨', () => {
  it('센서 매핑 상태', () => {
    expect(mapStatusTag('UNMAPPED')).toEqual({ label: '미매핑', color: 'orange' });
    expect(mapStatusTag('MAPPED')).toEqual({ label: '매핑됨', color: 'green' });
    expect(mapStatusTag('DISABLED')).toEqual({ label: '사용중지', color: 'gray' });
    expect(mapStatusTag('X')).toEqual({ label: 'X', color: 'gray' });
  });

  it('전송 상태', () => {
    expect(sendStatusTag('UNMAPPED')).toEqual({ label: '전송 제외(미매핑)', color: 'gray' });
    expect(sendStatusTag('PENDING')).toEqual({ label: '전송 대기', color: 'blue' });
    expect(sendStatusTag('SENT')).toEqual({ label: '전송 완료', color: 'green' });
    expect(sendStatusTag('FAILED')).toEqual({ label: '전송 실패', color: 'red' });
  });
});
