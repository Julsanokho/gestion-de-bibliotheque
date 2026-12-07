const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { authenticate, requireAuth, requireAdmin } = require('./auth');

const PORT = process.env.PORT || 8080;
const USERS_SERVICE_URL = process.env.USERS_SERVICE_URL || 'http://localhost:3003';
const BOOKS_SERVICE_URL = process.env.BOOKS_SERVICE_URL || 'http://localhost:3001';
const LOANS_SERVICE_URL = process.env.LOANS_SERVICE_URL || 'http://localhost:3002';

const app = express();

app.use(cors());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

app.get('/health', (req, res) => {
  res.json({ service: 'api-gateway', status: 'ok' });
});

app.use(authenticate);

// /api/books/... est redirigé vers books-service/books/...
function proxyTo(target) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    on: {
      error: (err, req, res) => {
        console.error(`Erreur proxy vers ${target} : ${err.message}`);
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Service momentanément indisponible' }));
      },
    },
  });
}

// Comptes : inscription et connexion publiques, le reste demande d'être connecté
function authAccess(req, res, next) {
  if (req.method === 'POST' && ['/register', '/login'].includes(req.path)) return next();
  return requireAuth(req, res, next);
}

// Livres : consultation publique, modification réservée aux administrateurs.
// La mise à jour du stock n'est appelée que par loans-service, à l'intérieur du réseau Docker.
function booksAccess(req, res, next) {
  if (/\/stock\/?$/.test(req.path)) {
    return res.status(403).json({ error: 'Route réservée aux services internes' });
  }
  if (req.method === 'GET') return next();
  return requireAdmin(req, res, next);
}

app.use('/api/auth', authAccess, proxyTo(`${USERS_SERVICE_URL}/auth`));
app.use('/api/books', booksAccess, proxyTo(`${BOOKS_SERVICE_URL}/books`));
app.use('/api/loans', requireAuth, proxyTo(`${LOANS_SERVICE_URL}/loans`));
app.use('/api/users', requireAdmin, proxyTo(`${USERS_SERVICE_URL}/users`));

app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable' });
});

app.listen(PORT, () => {
  console.log(`API Gateway démarrée sur le port ${PORT}`);
});
