'use client';

import React, { useMemo } from 'react';
import Tag from '@/components/ui/Tag';
import { Section } from '@/components/ui/Section';
import DataGrid, { type DataGridColumn } from '@/components/common/DataGrid';
import { formatAgo, mapStatusTag } from '@/lib/haccp/monitoring';
import type { HaccpSensor } from '@/lib/haccpApi';

interface Props {
  sensors: HaccpSensor[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  now: Date;
  showCompany: boolean;
  selectedSensorId?: string;
  onPageChange: (page: number, pageSize: number) => void;
  onSelectSensor: (sensorId: string) => void;
}

/** 수신된 센서 목록 — 처음 들어온 센서는 미매핑으로 자동 등록된다 */
export default function SensorTable(props: Props) {
  const { sensors, total, page, pageSize, loading, now, showCompany, selectedSensorId, onPageChange, onSelectSensor } = props;

  const columns: DataGridColumn<HaccpSensor>[] = useMemo(() => {
    const cols: DataGridColumn<HaccpSensor>[] = [
      { title: '센서 ID', dataIndex: 'sensor_id', width: 200, render: (v) => <span className="font-mono">{String(v)}</span> },
      { title: '최근값', dataIndex: 'last_value', width: 100, align: 'right', render: (v) => <span className="font-semibold">{(v as string) ?? '-'}</span> },
      {
        title: '마지막 측정',
        dataIndex: 'last_measured_dt',
        width: 260,
        render: (v) => (v ? `${new Date(v as string).toLocaleString('ko-KR')} (${formatAgo(v as string, now)})` : '-'),
      },
      {
        title: '매핑 상태',
        dataIndex: 'map_status',
        width: 110,
        align: 'center',
        render: (v) => {
          const t = mapStatusTag(String(v));
          return <Tag color={t.color}>{t.label}</Tag>;
        },
      },
      {
        title: '해썹 설비 / 항목',
        dataIndex: 'infra_id',
        width: 170,
        render: (_v, r) => (r.infra_id ? `${r.infra_id} / ${r.limit_crtr_artcl_cd ?? '-'}` : '-'),
      },
      { title: '에이전트', dataIndex: 'agent_id', width: 90, align: 'center' },
      {
        title: '최초 수신',
        dataIndex: 'create_dt',
        width: 170,
        render: (v) => new Date(v as string).toLocaleString('ko-KR'),
      },
    ];
    if (showCompany) cols.unshift({ title: '회사', dataIndex: 'company_cd', width: 130 });
    return cols;
  }, [now, showCompany]);

  return (
    <Section title="수신 센서" aside="행을 누르면 아래 수신 데이터가 해당 센서로 필터됩니다 · 미매핑 센서는 인증원으로 전송되지 않습니다">
      <DataGrid<HaccpSensor>
        columns={columns}
        dataSource={sensors}
        rowKey="sensor_seq"
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={onPageChange}
        emptyText="아직 수신된 센서가 없습니다."
        storageKey="haccp-monitoring-sensors"
        onRow={(r) => ({
          onClick: () => onSelectSensor(r.sensor_id),
          className: `cursor-pointer ${r.sensor_id === selectedSensorId ? 'bg-cyan-accent/5' : ''}`,
        })}
      />
    </Section>
  );
}
