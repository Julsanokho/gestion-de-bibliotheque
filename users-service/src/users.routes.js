const { Router } = require('express');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { ROLES, toPublicUser, findUserById, emailTaken, passwordError, readIdentity } = require('./userHelpers');

// Gestion des comptes par l'administrateur.
// L'API Gateway n'autorise ces routes qu'aux administrateurs.
const router = Router();

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Identifiant invalide' });
    return null;
  }
  return id;
}

function readRole(body, defaultRole = 'member') {
  const role = body?.role ?? defaultRole;
  return ROLES.includes(role) ? role : null;
}

router.get('/', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM users ORDER BY role, name');
  res.json(rows.map(toPublicUser));
});

router.post('/', async (req, res) => {
  const { name, email, error } = readIdentity(req.body);
  if (error) return res.status(400).json({ error });

  const role = readRole(req.body);
  if (!role) return res.status(400).json({ error: 'Rôle invalide (member ou admin)' });

  const invalidPassword = passwordError(req.body.password);
  if (invalidPassword) return res.status(400).json({ error: invalidPassword });

  if (await emailTaken(email)) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail' });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const { rows } = await db.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING *',
    [name, email, passwordHash, role]
  );
  res.status(201).json(toPublicUser(rows[0]));
});

// Le mot de passe est facultatif : laissé vide, il n'est pas modifié
router.put('/:id', async (req, res) => {
  const id = parseId(req, res);
  if (!id) return;

  const user = await findUserById(id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

  const { name, email, error } = readIdentity(req.body);
  if (error) return res.status(400).json({ error });

  const role = readRole(req.body, user.role);
  if (!role) return res.status(400).json({ error: 'Rôle invalide (member ou admin)' });

  const currentAdminId = Number(req.get('x-user-id'));
  if (id === currentAdminId && role !== 'admin') {
    return res.status(400).json({ error: 'Vous ne pouvez pas retirer vos propres droits d\'administrateur' });
  }

  if (await emailTaken(email, id)) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail' });
  }

  let passwordHash = user.password_hash;
  if (req.body.password) {
    const invalidPassword = passwordError(req.body.password);
    if (invalidPassword) return res.status(400).json({ error: invalidPassword });
    passwordHash = await bcrypt.hash(req.body.password, 10);
  }

  const { rows } = await db.query(
    `UPDATE users SET name = $1, email = $2, role = $3, password_hash = $4
     WHERE id = $5 RETURNING *`,
    [name, email, role, passwordHash, id]
  );
  res.json(toPublicUser(rows[0]));
});

router.delete('/:id', async (req, res) => {
  const id = parseId(req, res);
  if (!id) return;

  if (id === Number(req.get('x-user-id'))) {
    return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
  }

  const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [id]);
  if (!rowCount) return res.status(404).json({ error: 'Utilisateur introuvable' });

  res.status(204).end();
});

module.exports = router;
