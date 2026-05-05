# Somagraph API — Endpoint Reference

> Base URL: `https://api.somagraph.bio/v1`
> Authentication: Bearer JWT (wallet-signed challenge)

---

## Authentication

### POST `/auth/challenge`

Request a challenge nonce for wallet authentication.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `wallet` | string | Yes | Solana wallet address (base58) |

**Response — 200:**

```json
{
  "nonce": "a1b2c3d4e5f6...",
  "expiresAt": "2026-05-05T16:00:00Z"
}
```

---

### POST `/auth/token`

Exchange a signed challenge for a JWT access token.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `wallet` | string | Yes | Solana wallet address |
| `signature` | string | Yes | Base58-encoded Ed25519 signature of the nonce |
| `nonce` | string | Yes | The nonce from `/auth/challenge` |

**Response — 200:**

```json
{
  "token": "eyJhbGciOiJFZDI1NTE5...",
  "expiresAt": "2026-05-06T16:00:00Z"
}
```

**Errors:**

| Code | Description |
|------|-------------|
| 401 | Invalid signature or expired nonce |
| 429 | Rate limit exceeded |

---

## Analysis

### POST `/analyze`

Submit biomarker data and receive biological age analysis.

**Headers:**

| Header | Value |
|--------|-------|
| `Authorization` | `Bearer <jwt_token>` |
| `Content-Type` | `application/json` |

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `markers` | RawMarker[] | Yes | Array of biomarker readings |
| `chronologicalAge` | number | Yes | Patient age in years |
| `sex` | `"male"` \| `"female"` | Yes | Biological sex |
| `paymentMethod` | `"token"` \| `"usdc"` \| `"free"` | No | Default: `"free"` (if eligible) |

**RawMarker schema:**

```json
{
  "name": "Albumin",
  "value": 4.3,
  "unit": "g/dL",
  "referenceRange": "3.5-5.5"
}
```

**Response — 200:**

```json
{
  "phenoAge": 33.7,
  "ageAcceleration": -1.3,
  "longevityScore": 82,
  "compositeBioAge": 34.1,
  "narrative": "Your metabolic markers are well-controlled...",
  "priorities": [
    {
      "marker": "Vitamin D",
      "current": 22,
      "target": 50,
      "action": "Supplement 5,000 IU daily with K2 100mcg",
      "estimatedImpact": -1.2
    }
  ],
  "cohortPercentiles": {
    "ldl": 67,
    "hba1c": 78,
    "vitaminD": 20
  },
  "attestation": {
    "txSignature": "5Kx7...",
    "panelHash": "a1b2c3d4...",
    "slot": 289456123
  }
}
```

**Errors:**

| Code | Description |
|------|-------------|
| 400 | Insufficient markers for PhenoAge computation (need all 9) |
| 402 | Payment required (free trial used, no token/USDC payment) |
| 403 | Geofenced region |
| 429 | Rate limit exceeded |

---

### POST `/analyze/pdf`

Upload a lab result PDF for automated parsing and analysis.

**Headers:**

| Header | Value |
|--------|-------|
| `Authorization` | `Bearer <jwt_token>` |
| `Content-Type` | `multipart/form-data` |

**Form Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | Yes | PDF or image file (max 10MB) |
| `chronologicalAge` | number | Yes | Patient age |
| `sex` | string | Yes | `"male"` or `"female"` |

**Response:** Same schema as `POST /analyze`

---

## History

### GET `/history`

Retrieve all past analyses for the authenticated wallet.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `limit` | number | 20 | Max results (1-100) |
| `offset` | number | 0 | Pagination offset |

**Response — 200:**

```json
{
  "analyses": [
    {
      "id": "ana_abc123",
      "phenoAge": 33.7,
      "longevityScore": 82,
      "createdAt": "2026-05-05T12:00:00Z",
      "txSignature": "5Kx7..."
    }
  ],
  "total": 5,
  "hasMore": false
}
```

---

## Burn Dashboard

### GET `/stats/burns`

Public endpoint (no auth required). Returns protocol-wide burn statistics.

**Response — 200:**

```json
{
  "totalBurned": 47500000,
  "totalAnalyses": 12450,
  "burnRate24h": 130000,
  "circulatingSupply": 952500000,
  "lastBuybackTx": "3Jx9...",
  "lastBuybackAt": "2026-05-05T00:00:00Z"
}
```

---

## Webhooks (V2+)

### POST `/webhooks/register`

Register a webhook URL to receive analysis completion events.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `url` | string | Yes | HTTPS endpoint |
| `events` | string[] | Yes | `["analysis.completed", "burn.executed"]` |

**Webhook Payload:**

```json
{
  "event": "analysis.completed",
  "data": {
    "wallet": "YourWallet...",
    "phenoAge": 33.7,
    "longevityScore": 82,
    "txSignature": "5Kx7..."
  },
  "timestamp": "2026-05-05T12:00:00Z"
}
```

---

*Endpoint reference version 1.0. Somagraph API.*
