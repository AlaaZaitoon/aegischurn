import type {
  AnyPredictRequest,
  BatchCustomerItem,
  BatchScoreRequest,
  BatchScoreResponse,
  BenchmarkMetricsResponse,
  DatasetId,
  HealthResponse,
  PredictResponse,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const parsed = (await response.json()) as { detail?: unknown };
      if (typeof parsed.detail === 'string') {
        detail = parsed.detail;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function getHealth(
  datasetId: DatasetId = 'eu_retail',
  signal?: AbortSignal,
): Promise<HealthResponse> {
  return fetchJson<HealthResponse>(`/api/health?dataset_id=${encodeURIComponent(datasetId)}`, {
    signal,
  });
}

export function getBenchmarkMetrics(
  datasetId: DatasetId = 'eu_retail',
  signal?: AbortSignal,
): Promise<BenchmarkMetricsResponse> {
  return fetchJson<BenchmarkMetricsResponse>(
    `/api/metrics?dataset_id=${encodeURIComponent(datasetId)}`,
    { signal },
  );
}

export function getCohortSample(
  datasetId: DatasetId = 'eu_retail',
  signal?: AbortSignal,
): Promise<BatchCustomerItem[]> {
  return fetchJson<BatchCustomerItem[]>(
    `/api/cohort-sample?dataset_id=${encodeURIComponent(datasetId)}`,
    { signal },
  );
}

export function predictCustomer(
  payload: AnyPredictRequest,
  signal?: AbortSignal,
): Promise<PredictResponse> {
  return fetchJson<PredictResponse>('/api/predict', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}

export function batchScore(
  payload: BatchScoreRequest,
  signal?: AbortSignal,
): Promise<BatchScoreResponse> {
  return fetchJson<BatchScoreResponse>('/api/batch-score', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}
