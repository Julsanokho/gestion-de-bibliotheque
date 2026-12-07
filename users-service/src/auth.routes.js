const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { toPublicUser, findUserById, emailTaken, passwordError, readIdentity } = require('./userHelpers');

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET;
const TOKEN_DURATION = '8h';

function createToken(user) {
  return jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, {
    expiresIn: TOKEN_DURATION,
  });
}

// L'API Gateway vérifie le jeton et transmet l'identifiant dans l'en-tête x-user-id
function requireUser(req, res, next) {
  const id = Number(req.get('x-user-id'));
  if (!id) return res.status(401).json({ error: 'Authentification requise' });
  req.userId = id;
  next();
}

// Inscription publique : le compte créé est toujours un compte membre
router.post('/register', async (req, res) => {
  const { name, email, error } = readIdentity(req.body);
  if (error) return res.status(400).json({ error });

  const password = req.body.password;
  const invalidPassword = passwordError(password);
  if (invalidPassword) return res.status(400).json({ error: invalidPassword });

  if (await emailTaken(email)) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await db.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING *',
    [name, email, passwordHash]
  );

  res.status(201).json({ token: createToken(rows[0]), user: toPublicUser(rows[0]) });
});

router.post('/login', async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase();
  const password = req.body?.password;
  if (!email || typeof password !== 'string') {
    return res.status(400).json({ error: 'E-mail et mot de passe obligatoires' });
  }

  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'E-mail ou mot de passe incorrect' });
  }

  res.json({ token: createToken(user), user: toPublicUser(user) });
});

router.get('/me', requireUser, async (req, res) => {
  const user = await findUserById(req.userId);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

  res.json(toPublicUser(user));
});

router.put('/password', requireUser, async (req, res) => {
  const currentPassword = req.body?.current_password;
  const newPassword = req.body?.new_password;

  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({ error: 'Ancien et nouveau mot de passe obligatoires' });
  }
  const invalidPassword = passwordError(newPassword);
  if (invalidPassword) return res.status(400).json({ error: invalidPassword });

  const user = await findUserById(req.userId);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    return res.status(400).json({ error: 'Le mot de passe actuel est incorrect' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, user.id]);

  res.json({ message: 'Mot de passe modifié avec succès' });
});

module.exports = router;
