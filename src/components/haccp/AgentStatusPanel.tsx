'use client';

import React from 'react';
import { Radio } from 'lucide-react';
import Tag from '@/components/ui/Tag';
import Empty from '@/components/ui/Empty';
import { Section } from '@/components/ui/Section';
import { agentConnection, formatAgo } from '@/lib/haccp/monitoring';
import type { HaccpAgent } from '@/lib/haccpApi';

interface Props {
  agents: HaccpAgent[];
  now: Date;
  showCompany: boolean;
}

/** 엣지 에이전트(수집업체 프로그램) 연결 상태 카드 */
export default function AgentStatusPanel({ agents, now, showCompany }: Props) {
  return (
    <Section title="엣지 에이전트" aside="마지막 신호 기준 · 2분 이내 연결됨, 10분 이내 지연">
      {agents.length === 0 ? (
        <div className="py-6">
          <Empty description="발급된 에이전트가 없습니다." />
        </div>
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((a) => {
            const conn = agentConnection(a, now);
            return (
              <div key={a.agent_id} className="rounded-lg border border-gray-100 p-4" data-testid="haccp-agent-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Radio className="w-4 h-4 shrink-0 text-gray-400" />
                    <span className="font-semibold text-gray-800 truncate">{a.agent_nm}</span>
                  </div>
                  <Tag color={conn.color}>{conn.label}</Tag>
                </div>
                <dl className="mt-3 grid grid-cols-[88px_1fr] gap-y-1 text-[13px]">
                  {showCompany && (
                    <>
                      <dt className="text-gray-400">회사</dt>
                      <dd className="text-gray-700">{a.company_cd ?? '-'}</dd>
                    </>
                  )}
                  <dt className="text-gray-400">마지막 신호</dt>
                  <dd className="text-gray-700">
                    {formatAgo(a.last_seen_dt, now)}
                    {a.last_seen_dt && (
                      <span className="ml-1 text-gray-400">({new Date(a.last_seen_dt).toLocaleString('ko-KR')})</span>
                    )}
                  </dd>
                  <dt className="text-gray-400">버전</dt>
                  <dd className="text-gray-700">{a.agent_ver ?? '-'}</dd>
                  <dt className="text-gray-400">접속 IP</dt>
                  <dd className="text-gray-700">{a.last_ip ?? '-'}</dd>
                  <dt className="text-gray-400">키</dt>
                  <dd className="text-gray-700 font-mono">{a.key_prefix}…</dd>
                </dl>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}
