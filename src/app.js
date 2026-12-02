const express = require('express');
const path = require('path');
const cors = require('cors');
const methodOverride = require('method-override');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('../swagger.json');

const userRoutes = require('./routes/userRoutes');
const apiUserRoutes = require('./routes/apiUserRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const apiAnnouncementRoutes = require('./routes/apiAnnouncementRoutes');
const jobRoutes = require('./routes/jobRoutes');
const apiJobRoutes = require('./routes/apiJobRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const apiApplicationRoutes = require('./routes/apiApplicationRoutes');
const apiDepartmentRoutes = require('./routes/apiDepartmentRoutes');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const apiAuthRoutes = require('./routes/apiAuthRoutes');
const adminRoutes = require('./routes/adminRoutes');
const apiAdminRoutes = require('./routes/apiAdminRoutes');
const portalRoutes = require('./routes/portalRoutes');
const apiPortalRoutes = require('./routes/apiPortalRoutes');
const apiMailRoutes = require('./routes/apiMailRoutes');
const apiIntegrationRoutes = require('./routes/apiIntegrationRoutes');

const {
  loggerMiddleware,
  notFoundGuardian,
  errorGuardian,
  sessionMiddleware,
  authMiddleware,
  requireRole
} = require('./middlewares');

const app = express();

// Middlewares
app.use(loggerMiddleware);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(sessionMiddleware);
app.use(express.static(path.join(__dirname, '../public')));

// Template Engine (EJS for MVC Views)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Swagger UI Documentation
app.use('/api/swagger', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get('/api/swagger.json', (req, res) => {
  res.json(swaggerDocument);
});

// Authentication Web Routes (/register, /login)
app.use('/', authRoutes);

// MVC Web Routes (HTML Views)
app.use('/users', userRoutes);
app.use('/announcements', announcementRoutes);
app.use('/jobs', jobRoutes);
app.use('/applications', applicationRoutes);
app.use('/admin', adminRoutes);
app.use('/', portalRoutes);

// RESTful JSON API Routes
app.use('/api/me', apiPortalRoutes);
app.use('/api/auth', apiAuthRoutes);
app.use('/api/admin', apiAdminRoutes);
app.use('/api/users', apiUserRoutes);
app.use('/api/announcements', apiAnnouncementRoutes);
app.use('/api/jobs', apiJobRoutes);
app.use('/api/applications', apiApplicationRoutes);
app.use('/api/departments', apiDepartmentRoutes);
app.use('/api/mail', apiMailRoutes);
app.use('/api/integrations', apiIntegrationRoutes);
app.use('/api/health', healthRoutes);
app.use('/api', apiAuthRoutes);

// --- Basic & Introductory Routes ---

// GET / - Root welcome / Home page
app.get('/', (req, res) => {
  if (req.query.ok !== undefined) {
    return res.send('ok');
  }
  if (req.accepts('html')) {
    return res.sendFile(path.join(__dirname, '../public', 'index.html'));
  }
  res.status(200).json({
    message: 'Alumni Tracking System API is running',
    healthCheck: '/api/health',
    swaggerDocs: '/api/swagger',
    webUsers: '/users',
    apiUsers: '/api/users',
    webAnnouncements: '/announcements',
    apiAnnouncements: '/api/announcements',
    webJobs: '/jobs',
    apiJobs: '/api/jobs',
    webApplications: '/applications',
    apiApplications: '/api/applications',
    apiDepartments: '/api/departments'
  });
});

// GET /about - Temporary about page
app.get('/about', (req, res) => {
  res.sendFile(path.join(__dirname, '../public', 'about.html'));
});

// GET /brand - Brand guidelines page
app.get('/brand', (req, res) => {
  res.sendFile(path.join(__dirname, '../public', 'brand.html'));
});

// GET /home - Temporary main page
app.get('/home', (req, res) => {
  if (req.accepts('html')) {
    return res.sendFile(path.join(__dirname, '../public', 'index.html'));
  }
  res.send('temporary one main page');
});

// GET /hello - Returns Hello World
app.get('/hello', (req, res) => {
  res.send('Hello World');
});

// GET /hello/:name - Returns Hello <Name>!
app.get('/hello/:name', (req, res) => {
  const { name } = req.params;
  const formattedName = name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
  res.send(`Hello ${formattedName}!`);
});

// GET /sum/:number1/:number2 - Returns sum of two numbers
app.get('/sum/:number1/:number2', (req, res) => {
  const num1 = Number(req.params.number1);
  const num2 = Number(req.params.number2);

  if (isNaN(num1) || isNaN(num2)) {
    return res.status(400).send('Lütfen geçerli sayılar giriniz');
  }

  const sum = num1 + num2;
  res.send(`toplam= ${sum}`);
});

// Protected route endpoints demonstrating authMiddleware and RBAC requireRole
app.get('/api/protected', authMiddleware, (req, res) => {
  res.json({
    success: true,
    message: 'Access granted to protected resource.',
    user: req.user
  });
});

app.get('/api/admin-only', authMiddleware, requireRole('ADMIN'), (req, res) => {
  res.json({
    success: true,
    message: 'Admin clearance verified.',
    user: req.user
  });
});

app.get('/api/alumni-only', authMiddleware, requireRole('ALUMNI', 'ADMIN'), (req, res) => {
  res.json({
    success: true,
    message: 'Alumni access verified.',
    user: req.user
  });
});

// Test route for 5xx Guardian & error log testing
app.get('/api/test/error-500', (req, res, next) => {
  const testError = new Error('Simulated 500 server exception for 5xx Guardian verification');
  testError.status = 500;
  testError.reason = 'Database transaction deadlock simulated for 5xx Guardian';
  next(testError);
});

// 404 Guardian Middleware (returns 404 with reason)
app.use(notFoundGuardian);

// 5xx Guardian & Logs (logs to logs/error.logs)
app.use(errorGuardian);

module.exports = app;
