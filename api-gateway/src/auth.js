const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const USER_HEADERS = ['x-user-id', 'x-user-name', 'x-user-role'];

// Vérifie le jeton (s'il y en a un) et transmet l'utilisateur aux services via des en-têtes.
// Les en-têtes x-user-* envoyés par le client sont toujours supprimés pour éviter l'usurpation.
function authenticate(req, res, next) {
  USER_HEADERS.forEach((header) => delete req.headers[header]);

  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return next();

  try {
    const { id, name, role } = jwt.verify(authorization.slice(7), JWT_SECRET);
    req.user = { id, name, role };
    req.headers['x-user-id'] = String(id);
    req.headers['x-user-name'] = encodeURIComponent(name);
    req.headers['x-user-role'] = role;
    next();
  } catch {
    res.status(401).json({ error: 'Session expirée, veuillez vous reconnecter' });
  }
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Vous devez être connecté' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Vous devez être connecté' });
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Action réservée aux administrateurs' });
  }
  next();
}

module.exports = { authenticate, requireAuth, requireAdmin };
