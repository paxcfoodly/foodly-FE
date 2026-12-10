import apiClient from './apiClient';
import type { ApiResponse } from '@/types';

/** 엣지 에이전트 (BE TbHaccpAgent — 키 해시 제외) */
export interface HaccpAgent {
  agent_id: number;
  agent_nm: string;
  key_prefix: string;
  use_yn: string;
  last_seen_dt: string | null;
  last_ip: string | null;
  agent_ver: string | null;
  create_dt: string;
  company_cd?: string;
}

/** 수집 센서 (BE TbHaccpSensor) */
export interface HaccpSensor {
  [key: string]: unknown;
  company_cd: string;
  sensor_seq: number;
  sensor_id: string;
  agent_id: number;
  infra_id: string | null;
  limit_crtr_artcl_cd: string | null;
  map_status: string;
  last_value: string | null;
  last_measured_dt: string | null;
  last_received_dt: string | null;
  create_dt: string;
}

/** 수신 측정값 (BE TbHaccpMeasurement) */
export interface HaccpMeasurement {
  [key: string]: unknown;
  company_cd: string;
  meas_id: number;
  agent_id: number;
  sensor_id: string;
  client_msg_id: string | null;
  msrmt_vl: string;
  measured_dt: string;
  received_dt: string;
  infra_id: string | null;
  send_status: string;
  last_error: string | null;
}

export interface Paged<T> {
  rows: T[];
  total: number;
}

/** BE 목록 응답 { data: T[], pagination: { total } } → { rows, total } */
function toPaged<T>(body: ApiResponse<T[]> & { pagination?: { total?: number } }): Paged<T> {
  const rows = Array.isArray(body.data) ? body.data : [];
  return { rows, total: body.pagination?.total ?? rows.length };
}

/** GET /v1/haccp/agents */
export async function listHaccpAgentsApi(): Promise<HaccpAgent[]> {
  const res = await apiClient.get<ApiResponse<HaccpAgent[]>>('/v1/haccp/agents');
  return res.data.data ?? [];
}

/** GET /v1/haccp/sensors */
export async function listHaccpSensorsApi(params: { page: number; limit: number }): Promise<Paged<HaccpSensor>> {
  const res = await apiClient.get('/v1/haccp/sensors', { params });
  return toPaged<HaccpSensor>(res.data);
}

/** GET /v1/haccp/measurements */
export async function listHaccpMeasurementsApi(params: {
  page: number;
  limit: number;
  sensor_id?: string;
  send_status?: string;
}): Promise<Paged<HaccpMeasurement>> {
  const res = await apiClient.get('/v1/haccp/measurements', { params });
  return toPaged<HaccpMeasurement>(res.data);
}
