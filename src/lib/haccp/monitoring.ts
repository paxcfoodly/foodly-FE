/**
 * 스마트HACCP 수신 모니터링 — 화면 판정 규칙 (순수 함수, 컴포넌트에서 분리)
 */

export type TagInfo = { label: string; color: string };

const ONLINE_SEC = 120; // 2분 이내 신호 → 연결됨 (heartbeat 권장 주기 1분)
const DELAYED_SEC = 600; // 10분 이내 → 지연, 그 이후 → 끊김

export type AgentConnStatus = 'DISABLED' | 'NEVER' | 'ONLINE' | 'DELAYED' | 'OFFLINE';

const CONN_TAG: Record<AgentConnStatus, TagInfo> = {
  DISABLED: { label: '사용중지', color: 'gray' },
  NEVER: { label: '미접속', color: 'gray' },
  ONLINE: { label: '연결됨', color: 'green' },
  DELAYED: { label: '지연', color: 'yellow' },
  OFFLINE: { label: '끊김', color: 'red' },
};

function elapsedSec(iso: string | null | undefined, now: Date): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, (now.getTime() - t) / 1000);
}

/** 에이전트 연결 상태 — 마지막 신호(수집·heartbeat) 시각 기준 */
export function agentConnection(
  agent: { use_yn: string; last_seen_dt: string | null },
  now: Date = new Date(),
): TagInfo & { status: AgentConnStatus } {
  let status: AgentConnStatus;
  if (agent.use_yn !== 'Y') status = 'DISABLED';
  else {
    const sec = elapsedSec(agent.last_seen_dt, now);
    if (sec === null) status = 'NEVER';
    else if (sec <= ONLINE_SEC) status = 'ONLINE';
    else if (sec <= DELAYED_SEC) status = 'DELAYED';
    else status = 'OFFLINE';
  }
  return { status, ...CONN_TAG[status] };
}

/** "3분 전" 형식 경과 시간 */
export function formatAgo(iso: string | null | undefined, now: Date = new Date()): string {
  const sec = elapsedSec(iso, now);
  if (sec === null) return '-';
  if (sec < 10) return '방금 전';
  if (sec < 60) return `${Math.floor(sec)}초 전`;
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`;
  return `${Math.floor(sec / 86400)}일 전`;
}

const MAP_TAG: Record<string, TagInfo> = {
  UNMAPPED: { label: '미매핑', color: 'orange' },
  MAPPED: { label: '매핑됨', color: 'green' },
  DISABLED: { label: '사용중지', color: 'gray' },
};

/** 센서 매핑 상태 라벨 */
export function mapStatusTag(status: string): TagInfo {
  return MAP_TAG[status] ?? { label: status, color: 'gray' };
}

const SEND_TAG: Record<string, TagInfo> = {
  UNMAPPED: { label: '전송 제외(미매핑)', color: 'gray' },
  PENDING: { label: '전송 대기', color: 'blue' },
  SENT: { label: '전송 완료', color: 'green' },
  FAILED: { label: '전송 실패', color: 'red' },
};

/** 측정값 인증원 전송 상태 라벨 */
export function sendStatusTag(status: string): TagInfo {
  return SEND_TAG[status] ?? { label: status, color: 'gray' };
}

export const SEND_STATUS_OPTIONS = Object.entries(SEND_TAG).map(([value, t]) => ({ value, label: t.label }));
