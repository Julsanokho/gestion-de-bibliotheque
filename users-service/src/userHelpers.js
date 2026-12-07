const db = require('./db');

const MIN_PASSWORD_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['member', 'admin'];

function toPublicUser(user) {
  const { password_hash, ...publicUser } = user;
  return publicUser;
}

async function findUserById(id) {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0];
}

async function emailTaken(email, exceptId = null) {
  const { rows } = await db.query('SELECT id FROM users WHERE email = $1 AND id IS DISTINCT FROM $2', [
    email,
    exceptId,
  ]);
  return rows.length > 0;
}

function passwordError(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`;
  }
  return null;
}

// Vérifie le nom et l'e-mail ; renvoie un message d'erreur ou les valeurs nettoyées
function readIdentity(body) {
  const name = body?.name?.trim();
  const email = body?.email?.trim().toLowerCase();

  if (!name) return { error: 'Le nom est obligatoire' };
  if (!email || !EMAIL_PATTERN.test(email)) return { error: 'Adresse e-mail invalide' };
  return { name, email };
}

module.exports = {
  ROLES,
  toPublicUser,
  findUserById,
  emailTaken,
  passwordError,
  readIdentity,
};
