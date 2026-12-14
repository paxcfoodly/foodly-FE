'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '@/components/ui/Button';
import Switch from '@/components/ui/Switch';
import toast from '@/components/ui/toast';
import AgentStatusPanel from '@/components/haccp/AgentStatusPanel';
import SensorTable from '@/components/haccp/SensorTable';
import MeasurementTable, { type MeasurementFilter } from '@/components/haccp/MeasurementTable';
import { useAuthStore } from '@/stores/authStore';
import {
  listHaccpAgentsApi,
  listHaccpMeasurementsApi,
  listHaccpSensorsApi,
  type HaccpAgent,
  type HaccpMeasurement,
  type HaccpSensor,
} from '@/lib/haccpApi';
import { createRequestGate } from '@/lib/haccp/requestGate';

// 자동 갱신 주기 — 로딩 표시 없이 데이터만 바꿔 깜박이지 않음
const REFRESH_MS = 3_000;

/**
 * 스마트HACCP > 수신 모니터링 (foodly-FE#3 1차)
 * 데이터수집업체 엣지 에이전트가 보낸 측정값이 MES에 들어오는지 실시간 확인.
 */
export default function HaccpMonitoringPage() {
  const isSysAdmin = useAuthStore((s) => s.user?.roleCd === 'SYS_ADMIN');

  const [agents, setAgents] = useState<HaccpAgent[]>([]);
  const [sensors, setSensors] = useState<HaccpSensor[]>([]);
  const [sensorTotal, setSensorTotal] = useState(0);
  const [sensorPage, setSensorPage] = useState({ page: 1, size: 20 });
  const [meas, setMeas] = useState<HaccpMeasurement[]>([]);
  const [measTotal, setMeasTotal] = useState(0);
  const [measPage, setMeasPage] = useState({ page: 1, size: 50 });
  const [filter, setFilter] = useState<MeasurementFilter>({ sensor_id: '', send_status: '' });
  const [query, setQuery] = useState<MeasurementFilter>(filter); // 입력 디바운스 후 조회 조건
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const errorShown = useRef(false);
  const gate = useRef(createRequestGate());

  // 센서 ID 입력은 0.4초 멈추면 조회
  useEffect(() => {
    const t = setTimeout(() => setQuery({ sensor_id: filter.sensor_id.trim(), send_status: filter.send_status }), 400);
    return () => clearTimeout(t);
  }, [filter]);

  // silent = 자동 갱신: 로딩 덮개를 띄우지 않고, 이전 요청이 진행 중이면 건너뜀
  const load = useCallback(async (silent = false) => {
    const id = gate.current.begin(silent);
    if (id === null) return;
    if (!silent) setLoading(true);
    try {
      const [a, s, m] = await Promise.all([
        listHaccpAgentsApi(),
        listHaccpSensorsApi({ page: sensorPage.page, limit: sensorPage.size }),
        listHaccpMeasurementsApi({
          page: measPage.page,
          limit: measPage.size,
          sensor_id: query.sensor_id || undefined,
          send_status: query.send_status || undefined,
        }),
      ]);
      if (!gate.current.isLatest(id)) return; // 늦게 도착한 옛 응답은 버림
      setAgents(a);
      setSensors(s.rows);
      setSensorTotal(s.total);
      setMeas(m.rows);
      setMeasTotal(m.total);
      setNow(new Date());
      errorShown.current = false;
    } catch (err) {
      // 자동 새로고침 중 반복 오류는 한 번만 알림
      if (!errorShown.current) {
        const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
        toast.error(msg ?? '수신 현황 조회에 실패했습니다.');
        errorShown.current = true;
      }
    } finally {
      gate.current.end(id);
      if (gate.current.isLatest(id)) setLoading(false);
    }
  }, [sensorPage, measPage, query]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => load(true), REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, load]);

  const changeFilter = useCallback((f: MeasurementFilter) => {
    setFilter(f);
    setMeasPage((p) => ({ ...p, page: 1 }));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-800">수신 모니터링</h1>
          <p className="text-[13px] text-gray-500">
            데이터수집업체 엣지 에이전트가 보낸 센서 측정값을 확인합니다. 마지막 갱신 {now.toLocaleTimeString('ko-KR')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <Switch checked={autoRefresh} onChange={setAutoRefresh} />
            실시간 갱신 (3초)
          </label>
          <Button icon={<RefreshCw className="w-4 h-4" />} onClick={() => load()} loading={loading}>
            새로고침
          </Button>
        </div>
      </div>

      <AgentStatusPanel agents={agents} now={now} showCompany={isSysAdmin} />

      <SensorTable
        sensors={sensors}
        total={sensorTotal}
        page={sensorPage.page}
        pageSize={sensorPage.size}
        loading={loading}
        now={now}
        showCompany={isSysAdmin}
        selectedSensorId={query.sensor_id}
        onPageChange={(page, size) => setSensorPage({ page, size })}
        onSelectSensor={(id) => changeFilter({ ...filter, sensor_id: id === filter.sensor_id ? '' : id })}
      />

      <MeasurementTable
        rows={meas}
        total={measTotal}
        page={measPage.page}
        pageSize={measPage.size}
        loading={loading}
        now={now}
        showCompany={isSysAdmin}
        filter={filter}
        onFilterChange={changeFilter}
        onPageChange={(page, size) => setMeasPage({ page, size })}
      />
    </div>
  );
}
