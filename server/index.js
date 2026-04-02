'use strict';

require('dotenv').config();

const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const path = require('path');

const { db } = require('./db');
const SqliteStore = require('better-sqlite3-session-store')(session);

const ordersRouter = require('./routes/orders');
const authRouter = require('./routes/auth');
const dashboardRouter = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// Security headers — allow the customer form to be iframed from Webflow
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        frameAncestors: [
          "'self'",
          // Add your Webflow domain here, e.g. "https://cleanlaundry.com"
          ...(process.env.WEBFLOW_ORIGIN ? [process.env.WEBFLOW_ORIGIN] : ['*']),
        ],
      },
    },
    // Don't set X-Frame-Options — CSP frame-ancestors takes precedence
    frameguard: false,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Session configuration
app.use(
  session({
    store: new SqliteStore({ client: db, expired: { clear: true, intervalMs: 900000 } }),
    secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000, // 8 hours
    },
  })
);

// API routes
app.use('/api/orders', ordersRouter);
app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);

// Static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// Fallback: redirect root to form
app.get('/', (req, res) => {
  res.redirect('/form/');
});

app.listen(PORT, () => {
  console.log(`Clean Laundry server running on http://localhost:${PORT}`);
  console.log(`  Customer form: http://localhost:${PORT}/form/`);
  console.log(`  Employee dashboard: http://localhost:${PORT}/dashboard/`);
});
