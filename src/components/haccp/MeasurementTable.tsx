'use client';

import React, { useMemo } from 'react';
import Tag from '@/components/ui/Tag';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';
import { Section } from '@/components/ui/Section';
import DataGrid, { type DataGridColumn } from '@/components/common/DataGrid';
import { SEND_STATUS_OPTIONS, formatAgo, sendStatusTag } from '@/lib/haccp/monitoring';
import type { HaccpMeasurement } from '@/lib/haccpApi';

export interface MeasurementFilter {
  sensor_id: string;
  send_status: string;
}

interface Props {
  rows: HaccpMeasurement[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  now: Date;
  showCompany: boolean;
  filter: MeasurementFilter;
  onFilterChange: (f: MeasurementFilter) => void;
  onPageChange: (page: number, pageSize: number) => void;
}

/** 수신 측정값 원본 — 최신 측정 시각순 */
export default function MeasurementTable(props: Props) {
  const { rows, total, page, pageSize, loading, now, showCompany, filter, onFilterChange, onPageChange } = props;

  const columns: DataGridColumn<HaccpMeasurement>[] = useMemo(() => {
    const cols: DataGridColumn<HaccpMeasurement>[] = [
      { title: '번호', dataIndex: 'meas_id', width: 80, align: 'center' },
      { title: '측정 시각', dataIndex: 'measured_dt', width: 200, render: (v) => new Date(v as string).toLocaleString('ko-KR') },
      { title: '센서 ID', dataIndex: 'sensor_id', width: 180, render: (v) => <span className="font-mono">{String(v)}</span> },
      { title: '값', dataIndex: 'msrmt_vl', width: 90, align: 'right', render: (v) => <span className="font-semibold">{String(v)}</span> },
      {
        title: '수신',
        dataIndex: 'received_dt',
        width: 90,
        render: (v) => formatAgo(v as string, now),
      },
      {
        title: '전송 상태',
        dataIndex: 'send_status',
        width: 140,
        align: 'center',
        render: (v) => {
          const t = sendStatusTag(String(v));
          return <Tag color={t.color}>{t.label}</Tag>;
        },
      },
      { title: '해썹 설비', dataIndex: 'infra_id', width: 100, render: (v) => (v as string) ?? '-' },
      { title: '메시지 ID', dataIndex: 'client_msg_id', width: 220, ellipsis: true, render: (v) => (v as string) ?? '-' },
    ];
    if (showCompany) cols.unshift({ title: '회사', dataIndex: 'company_cd', width: 130 });
    return cols;
  }, [now, showCompany]);

  const filterBar = (
    <div className="flex items-center gap-2">
      <Input
        value={filter.sensor_id}
        onChange={(e) => onFilterChange({ ...filter, sensor_id: e.target.value })}
        allowClear
        onClear={() => onFilterChange({ ...filter, sensor_id: '' })}
        placeholder="센서 ID"
        className="w-44"
        aria-label="센서 ID 필터"
      />
      <Select
        value={filter.send_status}
        onChange={(e) => onFilterChange({ ...filter, send_status: e.target.value })}
        options={[{ value: '', label: '전송 상태 전체' }, ...SEND_STATUS_OPTIONS]}
        className="w-40"
        aria-label="전송 상태 필터"
      />
    </div>
  );

  return (
    <Section title="수신 데이터" aside={`총 ${total.toLocaleString()}건`} action={filterBar}>
      <DataGrid<HaccpMeasurement>
        columns={columns}
        dataSource={rows}
        rowKey="meas_id"
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={onPageChange}
        emptyText="조건에 맞는 수신 데이터가 없습니다."
        storageKey="haccp-monitoring-measurements"
      />
    </Section>
  );
}
