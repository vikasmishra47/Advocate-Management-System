const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { parseClientOrigins, isProjectVercelOrigin } = require('./config/env');
const { auth } = require('./middleware/auth');
const { requireStaff, requireClient } = require('./middleware/roles');
const { notFound } = require('./middleware/notFound');
const { errorHandler } = require('./middleware/errorHandler');
const { ensureUploadDir } = require('./services/documentUploadService');

const authRoutes = require('./routes/authRoutes');
const caseRoutes = require('./routes/caseRoutes');
const clientRoutes = require('./routes/clientRoutes');
const draftRoutes = require('./routes/draftRoutes');
const registryRoutes = require('./routes/registryRoutes');
const documentRoutes = require('./routes/documentRoutes');
const hearingRoutes = require('./routes/hearingRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const delegationRoutes = require('./routes/delegationRoutes');
const userRoutes = require('./routes/userRoutes');
const itrRoutes = require('./routes/itrRoutes');
const gstRoutes = require('./routes/gstRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const activityRoutes = require('./routes/activityRoutes');
const courtFeeRoutes = require('./routes/courtFeeRoutes');
const causeListRoutes = require('./routes/causeListRoutes');
const limitationRoutes = require('./routes/limitationRoutes');
const timeEntryRoutes = require('./routes/timeEntryRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const conflictRoutes = require('./routes/conflictRoutes');
const taskRoutes = require('./routes/taskRoutes');
const taskTemplateRoutes = require('./routes/taskTemplateRoutes');
const reportRoutes = require('./routes/reportRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { router: esignRoutes, publicRouter: esignPublicRoutes } = require('./routes/esignRoutes');
const portalRoutes = require('./routes/portalRoutes');
const externalDataRoutes = require('./routes/externalDataRoutes');
const judgmentRoutes = require('./routes/judgmentRoutes');
const rateTableRoutes = require('./routes/rateTableRoutes');
const researchRoutes = require('./routes/researchRoutes');
const aiRoutes = require('./routes/aiRoutes');

function createApp() {
  const app = express();
  const allowedOrigins = parseClientOrigins();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        callback(null, allowedOrigins.includes(origin) || isProjectVercelOrigin(origin));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  try {
    ensureUploadDir();
  } catch (err) {
    console.warn('Upload directory is not writable:', err.message);
  }
  app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, 'uploads'))));

  const health = (_req, res) => {
    res.json({ success: true, data: { status: 'ok', service: 'LegalHelp' } });
  };
  app.get('/', health);
  app.get('/health', health);
  app.get('/api/v1/health', health);

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/esign/public', esignPublicRoutes);

  app.use('/api/v1/portal', auth, requireClient, portalRoutes);

  app.use('/api/v1/cases', auth, requireStaff, caseRoutes);
  app.use('/api/v1/clients', auth, requireStaff, clientRoutes);
  app.use('/api/v1/drafts', auth, requireStaff, draftRoutes);
  app.use('/api/v1/registry', auth, requireStaff, registryRoutes);
  app.use('/api/v1/documents', auth, requireStaff, documentRoutes);
  app.use('/api/v1/hearings', auth, requireStaff, hearingRoutes);
  app.use('/api/v1/dashboard', auth, requireStaff, dashboardRoutes);
  app.use('/api/v1/delegations', auth, requireStaff, delegationRoutes);
  app.use('/api/v1/users', auth, requireStaff, userRoutes);
  app.use('/api/v1/itr', auth, requireStaff, itrRoutes);
  app.use('/api/v1/gst', auth, requireStaff, gstRoutes);
  app.use('/api/v1/calendar', auth, requireStaff, calendarRoutes);
  app.use('/api/v1/activity', auth, requireStaff, activityRoutes);
  app.use('/api/v1/court-fee', auth, requireStaff, courtFeeRoutes);
  app.use('/api/v1/cause-list', auth, requireStaff, causeListRoutes);
  app.use('/api/v1/limitations', auth, requireStaff, limitationRoutes);
  app.use('/api/v1/time-entries', auth, requireStaff, timeEntryRoutes);
  app.use('/api/v1/expenses', auth, requireStaff, expenseRoutes);
  app.use('/api/v1/invoices', auth, requireStaff, invoiceRoutes);
  app.use('/api/v1/conflict-check', auth, requireStaff, conflictRoutes);
  app.use('/api/v1/tasks', auth, requireStaff, taskRoutes);
  app.use('/api/v1/task-templates', auth, requireStaff, taskTemplateRoutes);
  app.use('/api/v1/reports', auth, requireStaff, reportRoutes);
  app.use('/api/v1/notifications', auth, requireStaff, notificationRoutes);
  app.use('/api/v1/esign', auth, requireStaff, esignRoutes);
  app.use('/api/v1/external-data', auth, requireStaff, externalDataRoutes);
  app.use('/api/v1/judgments', auth, requireStaff, judgmentRoutes);
  app.use('/api/v1/rate-tables', auth, requireStaff, rateTableRoutes);
  app.use('/api/v1/research', auth, requireStaff, researchRoutes);
  app.use('/api/v1/ai', auth, requireStaff, aiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
