/**
 * @somagraph/sdk — TypeScript SDK for the Somagraph API
 *
 * Provides typed methods for biological age analysis,
 * panel history retrieval, and burn statistics.
 */

import { Connection, PublicKey } from '@solana/web3.js';

// ─────────────────────────────────────────────────────────────────────
// CONFIGURATION
// ─────────────────────────────────────────────────────────────────────

export interface SomagraphConfig {
  /** JWT access token from wallet authentication */
  apiKey: string;
  /** Solana network: 'mainnet' | 'devnet' */
  network?: 'mainnet' | 'devnet';
  /** Override base URL (default: https://api.somagraph.bio/v1) */
  baseUrl?: string;
  /** Request timeout in ms (default: 30000) */
  timeout?: number;
}

// ─────────────────────────────────────────────────────────────────────
// REQUEST / RESPONSE TYPES
// ─────────────────────────────────────────────────────────────────────

export interface RawMarker {
  name: string;
  value: number;
  unit: string;
  referenceRange?: string;
}

export interface AnalyzeRequest {
  markers: RawMarker[];
  chronologicalAge: number;
  sex: 'male' | 'female';
  paymentMethod?: 'token' | 'usdc' | 'free';
}

export interface Priority {
  marker: string;
  current: number;
  target: number;
  action: string;
  estimatedImpact: number;
}

export interface Attestation {
  txSignature: string;
  panelHash: string;
  slot: number;
}

export interface AnalysisResult {
  phenoAge: number;
  ageAcceleration: number;
  longevityScore: number;
  compositeBioAge: number;
  narrative: string;
  priorities: Priority[];
  cohortPercentiles: Record<string, number>;
  attestation: Attestation;
}

export interface HistoryEntry {
  id: string;
  phenoAge: number;
  longevityScore: number;
  createdAt: string;
  txSignature: string;
}

export interface HistoryResponse {
  analyses: HistoryEntry[];
  total: number;
  hasMore: boolean;
}

export interface BurnStats {
  totalBurned: number;
  totalAnalyses: number;
  burnRate24h: number;
  circulatingSupply: number;
  lastBuybackTx: string;
  lastBuybackAt: string;
}

// ─────────────────────────────────────────────────────────────────────
// CLIENT
// ─────────────────────────────────────────────────────────────────────

export class SomagraphClient {
  private baseUrl: string;
  private apiKey: string;
  private timeout: number;

  constructor(config: SomagraphConfig) {
    this.apiKey = config.apiKey;
    this.timeout = config.timeout ?? 30_000;
    this.baseUrl =
      config.baseUrl ??
      (config.network === 'devnet'
        ? 'https://api-devnet.somagraph.bio/v1'
        : 'https://api.somagraph.bio/v1');
  }

  /**
   * Submit biomarker data for biological age analysis.
   */
  async analyze(request: AnalyzeRequest): Promise<AnalysisResult> {
    return this.post<AnalysisResult>('/analyze', request);
  }

  /**
   * Upload a lab result PDF for automated parsing and analysis.
   */
  async analyzePdf(
    file: File | Blob,
    chronologicalAge: number,
    sex: 'male' | 'female'
  ): Promise<AnalysisResult> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('chronologicalAge', String(chronologicalAge));
    formData.append('sex', sex);

    const response = await fetch(`${this.baseUrl}/analyze/pdf`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: formData,
      signal: AbortSignal.timeout(this.timeout),
    });

    if (!response.ok) {
      throw new SomagraphError(response.status, await response.text());
    }

    return response.json();
  }

  /**
   * Retrieve past analyses for the authenticated wallet.
   */
  async getHistory(limit = 20, offset = 0): Promise<HistoryResponse> {
    return this.get<HistoryResponse>(
      `/history?limit=${limit}&offset=${offset}`
    );
  }

  /**
   * Get protocol-wide burn statistics (public, no auth required).
   */
  async getBurnStats(): Promise<BurnStats> {
    const response = await fetch(`${this.baseUrl}/stats/burns`, {
      signal: AbortSignal.timeout(this.timeout),
    });

    if (!response.ok) {
      throw new SomagraphError(response.status, await response.text());
    }

    return response.json();
  }

  // ─── INTERNAL HELPERS ───────────────────────────────────────────

  private async post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeout),
    });

    if (!response.ok) {
      throw new SomagraphError(response.status, await response.text());
    }

    return response.json();
  }

  private async get<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
      signal: AbortSignal.timeout(this.timeout),
    });

    if (!response.ok) {
      throw new SomagraphError(response.status, await response.text());
    }

    return response.json();
  }
}

// ─────────────────────────────────────────────────────────────────────
// ERROR CLASS
// ─────────────────────────────────────────────────────────────────────

export class SomagraphError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string
  ) {
    super(`Somagraph API error ${status}: ${body}`);
    this.name = 'SomagraphError';
  }
}
