const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

const events = [];
const tenants = new Map();
const alerts = [];
const tenantRules = new Map();
const performanceMetrics = {
  totalRequests: 0,
  totalEvents: 0,
  averageProcessingTime: 0,
  requestTimings: []
};

const DEFAULT_TENANT_CONFIG = {
  retentionHours: 24,
  enabledMetrics: []
};

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/webhook/:tenantId', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

app.get('/wallboard/:tenantId', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

app.get('/events/:tenantId', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

app.post('/tenants/:tenantId/rules', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

app.get('/tenants/:tenantId/alerts', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

app.post('/tenants/:tenantId/replay', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

app.get('/performance', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`✅ Server listening on http://localhost:${port}`);
});

module.exports = {
  app,
  events,
  tenants,
  alerts,
  tenantRules,
  performanceMetrics,
  DEFAULT_TENANT_CONFIG
};

