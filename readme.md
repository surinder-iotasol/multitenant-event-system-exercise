# Multi-tenant Event Ingestion & Monitoring System (Senior Interview Exercise)

This repository contains an advanced Node.js exercise for **senior-level technical interviews**.

The exercise focuses on building a **multi-tenant event ingestion system** with:
- **Tenant isolation** and security
- **Configurable filtering rules** per tenant
- **Alerting system** with threshold-based triggers
- **Event replay** capability
- **Performance monitoring** and metrics
- **Data retention** policies

You will have **45 minutes** to implement the core functionality during the interview.

---

## 1. Getting Started

```bash
git clone <REPO_URL>
cd multitenant-event-system-exercise

npm install
npm start
# or, during development:
npm run dev
```

Server runs on: `http://localhost:3000`

Test health endpoint:
```bash
curl http://localhost:3000/health
```

---

## 2. Code Structure

**Main files:**
- `src/server.js` – Express app with multi-tenant support
  - `events` array – All events stored with tenant isolation
  - `tenants` Map – Tenant configurations
  - `alerts` array – Triggered alerts
  - `tenantRules` Map – Filtering/routing rules per tenant
  - `performanceMetrics` object – System performance tracking

---

## 3. Data Model

### Event Structure

```json
{
  "eventId": "evt_123",
  "tenantId": "acme-corp",
  "source": "queue-1",
  "metric": "jobs_completed",
  "value": 5,
  "timestamp": "2025-01-01T10:00:00Z",
  "tags": {
    "environment": "production",
    "region": "us-east-1"
  }
}
```

### Required Fields

| Field       | Type   | Description                                          |
|-------------|--------|------------------------------------------------------|
| `eventId`   | string | Unique identifier                                    |
| `tenantId`  | string | Tenant identifier (from URL path)                    |
| `source`    | string | Source identifier                                    |
| `metric`    | string | Metric name                                          |
| `value`     | number | Numeric value                                        |
| `timestamp` | string | ISO 8601 timestamp (UTC)                            |
| `tags`      | object | Optional key-value pairs for filtering              |

### Tenant Configuration

```json
{
  "tenantId": "acme-corp",
  "retentionHours": 24,
  "enabledMetrics": ["jobs_completed", "jobs_failed"]
}
```

### Filtering Rule

```json
{
  "ruleId": "rule_1",
  "tenantId": "acme-corp",
  "condition": {
    "metric": "jobs_failed",
    "operator": ">",
    "threshold": 10
  },
  "action": {
    "type": "alert",
    "severity": "high"
  }
}
```

---

## 4. Tasks (60 minutes)

| Task | Endpoint                          | Status      |
|------|-----------------------------------|-------------|
| 1    | `POST /webhook/:tenantId`         | **Required**|
| 2    | `GET /wallboard/:tenantId`        | **Required**|
| 3    | `GET /events/:tenantId`           | **Required**|
| 4    | `POST /tenants/:tenantId/rules`   | **Required**|
| 5    | `GET /tenants/:tenantId/alerts`   | Optional    |
| 6    | `POST /tenants/:tenantId/replay`  | Optional    |
| 7    | `GET /performance`                | Optional    |

---

### Task 1 – POST /webhook/:tenantId (Required)

**Endpoint:**
```http
POST /webhook/:tenantId
Content-Type: application/json
```

**Request Body:**

The endpoint accepts either a **single event object** or an **array of event objects**.

**Single Event:**
```json
{
  "eventId": "evt_1",
  "source": "queue-1",
  "metric": "jobs_completed",
  "value": 5,
  "timestamp": "2025-01-01T10:00:00Z",
  "tags": {
    "environment": "production",
    "region": "us-east-1"
  }
}
```

**Multiple Events (Array):**
```json
[
  {
    "eventId": "evt_1",
    "source": "queue-1",
    "metric": "jobs_completed",
    "value": 5,
    "timestamp": "2025-01-01T10:00:00Z",
    "tags": { "environment": "production" }
  },
  {
    "eventId": "evt_2",
    "source": "queue-2",
    "metric": "jobs_failed",
    "value": 2,
    "timestamp": "2025-01-01T10:05:00Z",
    "tags": { "environment": "production" }
  }
]
```

**Requirements:**

1. **Tenant Validation:**
   - Verify tenant exists or create default configuration
   - Store tenant config in `tenants` Map if new
   - The `:tenantId` in the URL path identifies which tenant the events belong to

2. **Accept single event or array of events:**
   - If single object: process as one event
   - If array: process each event in the array

3. **Validate required fields:**
   - `eventId` – string, unique identifier
   - `source` – string, source identifier
   - `metric` – string, metric name
   - `value` – number, numeric value
   - `timestamp` – string, ISO 8601 format (UTC)
   - `tags` – object (optional), key-value pairs for filtering
   - Note: `tenantId` is automatically added from the URL path, don't include it in the request body

4. **Metric Filtering:**
   - If tenant has `enabledMetrics` configured, only accept events with metrics in that list
   - Reject others with `400 Bad Request`

5. **Apply Filtering Rules:**
   - Check all rules for this tenant from `tenantRules` Map
   - If event matches rule condition, trigger alert:
     - Add to `alerts` array with:
       - `alertId`, `tenantId`, `ruleId`, `event`, `severity`, `timestamp`

6. **Store event:**
   - Add `tenantId` to event object
   - Store in `events` array
   - Track performance metrics (increment counters, record timing)

7. **Data Retention:**
   - After storing, check retention policy
   - Remove events older than `retentionHours` (default 24 hours)
   - Only remove events for this tenant

**Response:**
```json
{
  "status": "ok",
  "tenantId": "acme-corp",
  "received": 5,
  "stored": 5,
  "alertsTriggered": 2
}
```

---

### Task 2 – GET /wallboard/:tenantId (Required)

**Endpoint:**
```http
GET /wallboard/:tenantId
```

**Query Parameters:**
- `metric` (optional) – Filter by specific metric name
- `source` (optional) – Filter by specific source name

**Example Requests:**

**Get all metrics for a tenant:**
```bash
curl http://localhost:3000/wallboard/acme-corp
```

**Get specific metric:**
```bash
curl http://localhost:3000/wallboard/acme-corp?metric=jobs_completed
```

**Get metrics filtered by source:**
```bash
curl http://localhost:3000/wallboard/acme-corp?source=queue-1
```

**Get specific metric from specific source:**
```bash
curl http://localhost:3000/wallboard/acme-corp?metric=jobs_completed&source=queue-1
```

**Requirements:**

1. **Tenant Isolation:**
   - Only return events for the specified `:tenantId`
   - Return `404` if tenant doesn't exist

2. **Filtering:**
   - Apply optional `metric` and `source` query parameters

3. **Aggregate by metric:**
   - Group filtered events by `metric`
   - For each metric, calculate:
     - `eventCount` – Total events
     - `lastValue` – Most recent value
     - `avgValue` – Average value
     - `minValue`, `maxValue` – Min/max values
     - `totalValue` – Sum of all values
     - `sources` – Array of unique sources for this metric

4. **Response format:**
```json
{
  "tenantId": "acme-corp",
  "totalEvents": 150,
  "metrics": [
    {
      "metric": "jobs_completed",
      "eventCount": 75,
      "lastValue": 12,
      "avgValue": 8.5,
      "minValue": 1,
      "maxValue": 25,
      "totalValue": 637.5,
      "sources": ["queue-1", "queue-2"]
    }
  ],
  "filters": {
    "metric": null,
    "source": null
  }
}
```

---

### Task 3 – GET /events/:tenantId (Required)

**Endpoint:**
```http
GET /events/:tenantId
```

**Query Parameters:**
- `metric` (optional) – Filter by metric name
- `source` (optional) – Filter by source name
- `from` (optional) – ISO timestamp (start range, inclusive)
- `to` (optional) – ISO timestamp (end range, inclusive)
- `limit` (optional) – Max events to return (default: 100, max: 1000)
- `offset` (optional) – Pagination offset (default: 0)

**Example Requests:**

**Get all events (paginated):**
```bash
curl http://localhost:3000/events/acme-corp?limit=50&offset=0
```

**Get events for specific metric:**
```bash
curl http://localhost:3000/events/acme-corp?metric=jobs_completed&limit=20
```

**Get events within time range:**
```bash
curl "http://localhost:3000/events/acme-corp?from=2025-01-01T00:00:00Z&to=2025-01-01T12:00:00Z"
```

**Get events with multiple filters:**
```bash
curl "http://localhost:3000/events/acme-corp?metric=jobs_completed&source=queue-1&from=2025-01-01T00:00:00Z&to=2025-01-01T12:00:00Z&limit=100"
```

**Get next page:**
```bash
curl http://localhost:3000/events/acme-corp?limit=50&offset=50
```

**Requirements:**

1. **Tenant Isolation:**
   - Only return events for specified tenant

2. **Apply Filters:**
   - Filter by `metric`, `source`, `from`, `to` timestamps
   - Support pagination with `limit` and `offset`

3. **Sorting:**
   - Sort by `timestamp` descending (newest first)

4. **Response format:**
```json
{
  "tenantId": "acme-corp",
  "total": 150,
  "limit": 100,
  "offset": 0,
  "events": [
    { /* event objects */ }
  ]
}
```

---

### Task 4 – POST /tenants/:tenantId/rules (Required)

**Endpoint:**
```http
POST /tenants/:tenantId/rules
Content-Type: application/json
```

**Purpose:**
This endpoint allows you to create filtering/alerting rules for a tenant. Rules are evaluated against incoming events via the `/webhook/:tenantId` endpoint. When an event matches a rule's condition, an alert is automatically triggered and stored.

**How Rules Work:**
1. Rules are stored per tenant in the `tenantRules` Map
2. When events arrive via `/webhook/:tenantId`, all rules for that tenant are evaluated
3. If an event's `value` matches the rule condition (e.g., `value > threshold`), an alert is created
4. Alerts are stored in the `alerts` array and can be retrieved via `/tenants/:tenantId/alerts`

**Request Body:**
```json
{
  "ruleId": "rule_1",
  "condition": {
    "metric": "jobs_failed",
    "operator": ">",
    "threshold": 10
  },
  "action": {
    "type": "alert",
    "severity": "high"
  }
}
```

**Request Body Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `ruleId` | string | Yes | Unique identifier for this rule within the tenant. Must be unique per tenant. |
| `condition` | object | Yes | Condition to evaluate against events |
| `condition.metric` | string | Yes | Metric name to monitor (must match `metric` field in events) |
| `condition.operator` | string | Yes | Comparison operator: `">"`, `"<"`, `">="`, `"<="`, `"=="`, `"!="` |
| `condition.threshold` | number | Yes | Threshold value to compare against event's `value` field |
| `action` | object | Yes | Action to take when condition matches |
| `action.type` | string | Yes | Must be `"alert"` (only alert type supported) |
| `action.severity` | string | Yes | Alert severity: `"low"`, `"medium"`, or `"high"` |

**Rule Evaluation Logic:**

When an event arrives, each rule is evaluated as follows:
- Check if event's `metric` matches `condition.metric`
- If match, compare event's `value` with `condition.threshold` using `condition.operator`
- If condition is true, trigger the alert action

**Example Evaluations:**

| Rule Condition | Event Value | Result |
|----------------|-------------|--------|
| `metric: "jobs_failed", operator: ">", threshold: 10` | `value: 15` | ✅ Alert triggered (15 > 10) |
| `metric: "jobs_failed", operator: ">", threshold: 10` | `value: 5` | ❌ No alert (5 is not > 10) |
| `metric: "latency", operator: ">=", threshold: 1000` | `value: 1000` | ✅ Alert triggered (1000 >= 1000) |
| `metric: "jobs_completed", operator: "<", threshold: 5` | `value: 3` | ✅ Alert triggered (3 < 5) |
| `metric: "status", operator: "==", threshold: 0` | `value: 0` | ✅ Alert triggered (0 == 0) |
| `metric: "status", operator: "!=", threshold: 0` | `value: 1` | ✅ Alert triggered (1 != 0) |

**Example Requests:**

**Create a high-severity alert rule:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/rules \
  -H "Content-Type: application/json" \
  -d '{
    "ruleId": "rule_1",
    "condition": {
      "metric": "jobs_failed",
      "operator": ">",
      "threshold": 10
    },
    "action": {
      "type": "alert",
      "severity": "high"
    }
  }'
```

**Create a medium-severity alert rule:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/rules \
  -H "Content-Type: application/json" \
  -d '{
    "ruleId": "rule_2",
    "condition": {
      "metric": "latency",
      "operator": ">=",
      "threshold": 1000
    },
    "action": {
      "type": "alert",
      "severity": "medium"
    }
  }'
```

**Create a low-severity alert rule:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/rules \
  -H "Content-Type: application/json" \
  -d '{
    "ruleId": "rule_3",
    "condition": {
      "metric": "jobs_completed",
      "operator": "<",
      "threshold": 5
    },
    "action": {
      "type": "alert",
      "severity": "low"
    }
  }'
```

**Response:**
```json
{
  "status": "ok",
  "ruleId": "rule_1",
  "tenantId": "acme-corp"
}
```

**Error Response (duplicate ruleId):**
```json
{
  "error": "Rule already exists",
  "ruleId": "rule_1",
  "tenantId": "acme-corp"
}
```

**Requirements:**

1. **Tenant Validation:**
   - Verify tenant exists (create default config if new)
   - Tenant is identified by `:tenantId` in URL path

2. **Validate Request Body:**
   - **ruleId validation:**
     - Must be a non-empty string
     - Must be unique within the tenant (check existing rules in `tenantRules` Map)
     - If duplicate, return `400 Bad Request` with error message
   
   - **condition validation:**
     - `condition` must be an object
     - `condition.metric` must be a non-empty string
     - `condition.operator` must be exactly one of: `">"`, `"<"`, `">="`, `"<="`, `"=="`, `"!="`
     - `condition.threshold` must be a valid number (integer or float)
     - Return `400 Bad Request` if any condition field is invalid
   
   - **action validation:**
     - `action` must be an object
     - `action.type` must be exactly `"alert"` (case-sensitive)
     - `action.severity` must be exactly one of: `"low"`, `"medium"`, `"high"` (case-sensitive)
     - Return `400 Bad Request` if action is invalid

3. **Store Rule:**
   - Store rule in `tenantRules` Map
   - Key: `tenantId` (from URL path)
   - Value: Array of rule objects
   - If tenant has no rules yet, initialize with empty array, then add rule
   - If tenant already has rules, append new rule to existing array
   - Rule object should include: `ruleId`, `condition`, `action`, and optionally `tenantId`

4. **Success Response:**
   - Return `201 Created` status code
   - Response body:
     ```json
     {
       "status": "ok",
       "ruleId": "rule_1",
       "tenantId": "acme-corp"
     }
     ```

5. **Error Responses:**

   **400 Bad Request - Invalid ruleId (duplicate):**
   ```json
   {
     "error": "Rule already exists",
     "ruleId": "rule_1",
     "tenantId": "acme-corp"
   }
   ```

   **400 Bad Request - Invalid operator:**
   ```json
   {
     "error": "Invalid operator",
     "details": "Operator must be one of: >, <, >=, <=, ==, !=",
     "received": ">>"
   }
   ```

   **400 Bad Request - Invalid severity:**
   ```json
   {
     "error": "Invalid severity",
     "details": "Severity must be one of: low, medium, high",
     "received": "critical"
   }
   ```

   **400 Bad Request - Missing required field:**
   ```json
   {
     "error": "Validation failed",
     "details": "Missing required field: condition.metric"
   }
   ```

   **400 Bad Request - Invalid threshold:**
   ```json
   {
     "error": "Validation failed",
     "details": "condition.threshold must be a number",
     "received": "abc"
   }
   ```

**Usage Notes:**
- Rules are evaluated **after** events pass validation and metric filtering
- Multiple rules can exist for the same metric with different thresholds
- Rules are evaluated in the order they were created
- If an event matches multiple rules, multiple alerts will be created (one per matching rule)
- Rules persist in memory until server restart (no persistence to database)
- To modify a rule, you would need to delete and recreate it (delete functionality not included in this exercise)

---

### Task 5 – GET /tenants/:tenantId/alerts (Optional)

**Endpoint:**
```http
GET /tenants/:tenantId/alerts
```

**Query Parameters:**
- `severity` (optional) – Filter by severity (`"low"`, `"medium"`, or `"high"`)
- `from` (optional) – ISO timestamp (start range, inclusive)
- `to` (optional) – ISO timestamp (end range, inclusive)
- `limit` (optional) – Max alerts to return (default: 50, max: 500)

**Example Requests:**

**Get all alerts for a tenant:**
```bash
curl http://localhost:3000/tenants/acme-corp/alerts
```

**Get high-severity alerts only:**
```bash
curl http://localhost:3000/tenants/acme-corp/alerts?severity=high
```

**Get alerts within time range:**
```bash
curl "http://localhost:3000/tenants/acme-corp/alerts?from=2025-01-01T00:00:00Z&to=2025-01-01T12:00:00Z"
```

**Get high-severity alerts with limit:**
```bash
curl http://localhost:3000/tenants/acme-corp/alerts?severity=high&limit=100
```

**Get alerts with all filters:**
```bash
curl "http://localhost:3000/tenants/acme-corp/alerts?severity=high&from=2025-01-01T00:00:00Z&to=2025-01-01T12:00:00Z&limit=50"
```

**Requirements:**

1. **Filter alerts:**
   - Only return alerts for specified tenant
   - Apply optional filters

2. **Response format:**
```json
{
  "tenantId": "acme-corp",
  "total": 25,
  "alerts": [
    {
      "alertId": "alert_1",
      "ruleId": "rule_1",
      "severity": "high",
      "event": { /* event object */ },
      "timestamp": "2025-01-01T10:00:00Z",
      "condition": {
        "metric": "jobs_failed",
        "operator": ">",
        "threshold": 10
      }
    }
  ]
}
```

---

### Task 6 – POST /tenants/:tenantId/replay (Optional)

**Endpoint:**
```http
POST /tenants/:tenantId/replay
Content-Type: application/json
```

**Request Body:**
```json
{
  "from": "2025-01-01T00:00:00Z",
  "to": "2025-01-01T12:00:00Z",
  "metric": "jobs_completed"
}
```

**Request Body Fields:**
- `from` – string (required), ISO timestamp (start range, inclusive)
- `to` – string (required), ISO timestamp (end range, inclusive)
- `metric` – string (optional), filter by specific metric name

**Example Requests:**

**Replay all events in time range:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/replay \
  -H "Content-Type: application/json" \
  -d '{
    "from": "2025-01-01T00:00:00Z",
    "to": "2025-01-01T12:00:00Z"
  }'
```

**Replay specific metric events:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/replay \
  -H "Content-Type: application/json" \
  -d '{
    "from": "2025-01-01T00:00:00Z",
    "to": "2025-01-01T12:00:00Z",
    "metric": "jobs_completed"
  }'
```

**Replay failed jobs events:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/replay \
  -H "Content-Type: application/json" \
  -d '{
    "from": "2025-01-01T00:00:00Z",
    "to": "2025-01-01T12:00:00Z",
    "metric": "jobs_failed"
  }'
```

**Response:**
```json
{
  "status": "ok",
  "tenantId": "acme-corp",
  "eventsProcessed": 50,
  "alertsTriggered": 5
}
```

**Requirements:**

1. **Find matching events:**
   - Filter events by tenant, time range, and optional metric

2. **Replay processing:**
   - Re-process each event as if it were new
   - Apply current filtering rules
   - Trigger alerts if conditions match
   - Do NOT store duplicate events (check `eventId`)

3. **Response:**
```json
{
  "status": "ok",
  "tenantId": "acme-corp",
  "eventsProcessed": 50,
  "alertsTriggered": 5
}
```

---

### Task 7 – GET /performance (Optional)

**Endpoint:**
```http
GET /performance
```

**Example Request:**

**Get system performance metrics:**
```bash
curl http://localhost:3000/performance
```

**Response:**
```json
{
  "totalRequests": 1000,
  "totalEvents": 5000,
  "averageProcessingTime": 12.5,
  "requestsPerSecond": 10.2,
  "eventsPerTenant": {
    "acme-corp": 3000,
    "beta-inc": 2000
  },
  "uptime": 3600000
}
```

**Response Fields:**
- `totalRequests` – number, total API requests processed since server start
- `totalEvents` – number, total events ingested across all tenants
- `averageProcessingTime` – number, average time to process webhook request in milliseconds
- `requestsPerSecond` – number, current request rate (calculated over last minute)
- `eventsPerTenant` – object, breakdown of event counts per tenant
- `uptime` – number, server uptime in milliseconds

**Requirements:**

1. **Calculate performance metrics:**
   - Track `totalRequests` – Total API requests processed since server start
   - Track `totalEvents` – Total events ingested across all tenants
   - Calculate `averageProcessingTime` – Average time to process webhook request (ms)
   - Calculate `requestsPerSecond` – Current request rate (over last minute)
   - Calculate `eventsPerTenant` – Breakdown of event counts per tenant
   - Track `uptime` – Server uptime in milliseconds

---

## 5. Example Requests

### Insert Single Event

Send a single event to a tenant:

```bash
curl -X POST http://localhost:3000/webhook/acme-corp \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt_1",
    "source": "queue-1",
    "metric": "jobs_completed",
    "value": 5,
    "timestamp": "2025-01-01T10:00:00Z",
    "tags": { "environment": "production" }
  }'
```

**Response:**
```json
{
  "status": "ok",
  "tenantId": "acme-corp",
  "received": 1,
  "stored": 1,
  "alertsTriggered": 0
}
```

### Insert Multiple Events (Batch)

Send multiple events in a single request:

```bash
curl -X POST http://localhost:3000/webhook/acme-corp \
  -H "Content-Type: application/json" \
  -d '[
    {
      "eventId": "evt_1",
      "source": "queue-1",
      "metric": "jobs_completed",
      "value": 5,
      "timestamp": "2025-01-01T10:00:00Z",
      "tags": { "environment": "production" }
    },
    {
      "eventId": "evt_2",
      "source": "queue-2",
      "metric": "jobs_failed",
      "value": 2,
      "timestamp": "2025-01-01T10:05:00Z",
      "tags": { "environment": "production" }
    },
    {
      "eventId": "evt_3",
      "source": "queue-1",
      "metric": "jobs_completed",
      "value": 8,
      "timestamp": "2025-01-01T10:10:00Z",
      "tags": { "environment": "staging" }
    }
  ]'
```

**Response:**
```json
{
  "status": "ok",
  "tenantId": "acme-corp",
  "received": 3,
  "stored": 3,
  "alertsTriggered": 1
}
```

**Note:** The tenant (`acme-corp`) is specified in the URL path. The first time you send events to a tenant, it will be automatically created with default configuration.

### Get Tenant Wallboard

**Get all metrics:**
```bash
curl http://localhost:3000/wallboard/acme-corp
```

**Get specific metric:**
```bash
curl http://localhost:3000/wallboard/acme-corp?metric=jobs_completed
```

**Get metrics filtered by source:**
```bash
curl http://localhost:3000/wallboard/acme-corp?source=queue-1
```

**Response:**
```json
{
  "tenantId": "acme-corp",
  "totalEvents": 150,
  "metrics": [
    {
      "metric": "jobs_completed",
      "eventCount": 75,
      "lastValue": 12,
      "avgValue": 8.5,
      "minValue": 1,
      "maxValue": 25,
      "totalValue": 637.5,
      "sources": ["queue-1", "queue-2"]
    }
  ],
  "filters": {
    "metric": "jobs_completed",
    "source": null
  }
}
```

### Get Tenant Events

**Get all events (paginated):**
```bash
curl http://localhost:3000/events/acme-corp?limit=50&offset=0
```

**Get events for specific metric:**
```bash
curl http://localhost:3000/events/acme-corp?metric=jobs_completed&limit=20
```

**Get events within time range:**
```bash
curl "http://localhost:3000/events/acme-corp?from=2025-01-01T00:00:00Z&to=2025-01-01T12:00:00Z"
```

**Get events with multiple filters:**
```bash
curl "http://localhost:3000/events/acme-corp?metric=jobs_completed&source=queue-1&from=2025-01-01T00:00:00Z&to=2025-01-01T12:00:00Z&limit=100"
```

**Response:**
```json
{
  "tenantId": "acme-corp",
  "total": 150,
  "limit": 50,
  "offset": 0,
  "events": [
    {
      "eventId": "evt_1",
      "tenantId": "acme-corp",
      "source": "queue-1",
      "metric": "jobs_completed",
      "value": 5,
      "timestamp": "2025-01-01T10:00:00Z",
      "tags": { "environment": "production" }
    }
  ]
}
```

### Create Filtering Rule

**Create high-severity alert rule:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/rules \
  -H "Content-Type: application/json" \
  -d '{
    "ruleId": "rule_1",
    "condition": {
      "metric": "jobs_failed",
      "operator": ">",
      "threshold": 10
    },
    "action": {
      "type": "alert",
      "severity": "high"
    }
  }'
```

**Response:**
```json
{
  "status": "ok",
  "ruleId": "rule_1",
  "tenantId": "acme-corp"
}
```

### Get Alerts

**Get all alerts:**
```bash
curl http://localhost:3000/tenants/acme-corp/alerts
```

**Get high-severity alerts only:**
```bash
curl http://localhost:3000/tenants/acme-corp/alerts?severity=high
```

**Get alerts within time range:**
```bash
curl "http://localhost:3000/tenants/acme-corp/alerts?from=2025-01-01T00:00:00Z&to=2025-01-01T12:00:00Z"
```

**Response:**
```json
{
  "tenantId": "acme-corp",
  "total": 25,
  "alerts": [
    {
      "alertId": "alert_1",
      "ruleId": "rule_1",
      "severity": "high",
      "event": {
        "eventId": "evt_1",
        "tenantId": "acme-corp",
        "source": "queue-1",
        "metric": "jobs_failed",
        "value": 15,
        "timestamp": "2025-01-01T10:00:00Z"
      },
      "timestamp": "2025-01-01T10:00:00Z",
      "condition": {
        "metric": "jobs_failed",
        "operator": ">",
        "threshold": 10
      }
    }
  ]
}
```

### Replay Events

**Replay all events in time range:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/replay \
  -H "Content-Type: application/json" \
  -d '{
    "from": "2025-01-01T00:00:00Z",
    "to": "2025-01-01T12:00:00Z"
  }'
```

**Replay specific metric events:**
```bash
curl -X POST http://localhost:3000/tenants/acme-corp/replay \
  -H "Content-Type: application/json" \
  -d '{
    "from": "2025-01-01T00:00:00Z",
    "to": "2025-01-01T12:00:00Z",
    "metric": "jobs_completed"
  }'
```

**Response:**
```json
{
  "status": "ok",
  "tenantId": "acme-corp",
  "eventsProcessed": 50,
  "alertsTriggered": 5
}
```

### Get Performance Metrics

**Get system performance:**
```bash
curl http://localhost:3000/performance
```

**Response:**
```json
{
  "totalRequests": 1000,
  "totalEvents": 5000,
  "averageProcessingTime": 12.5,
  "requestsPerSecond": 10.2,
  "eventsPerTenant": {
    "acme-corp": 3000,
    "beta-inc": 2000
  },
  "uptime": 3600000
}
```

---

## 6. Implementation Notes

**Key Challenges:**
- **Tenant Isolation:** Ensure strict separation between tenants
- **Rule Evaluation:** Efficiently evaluate conditions against events
- **Alert Triggering:** Avoid duplicate alerts for same event
- **Performance:** Efficient filtering and aggregation
- **Data Retention:** Clean up old events without impacting performance

**Security Considerations:**
- Validate tenant access (in real system, would use auth tokens)
- Ensure tenantId from URL matches event tenantId
- Prevent cross-tenant data leakage

**Performance Optimizations:**
- Use Maps for O(1) tenant lookups
- Index events by tenantId for faster filtering
- Consider batch processing for retention cleanup

**Error Handling:**
- Return appropriate HTTP status codes
- Provide clear error messages
- Handle edge cases (empty arrays, invalid timestamps, etc.)

---

> 💡 **Focus on:**
> - Multi-tenancy architecture
> - Rule engine design
> - Efficient data filtering
> - Performance optimization
> - Clean separation of concerns

