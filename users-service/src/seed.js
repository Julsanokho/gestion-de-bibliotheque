const bcrypt = require('bcryptjs');
const db = require('./db');

// Comptes de démonstration, créés au démarrage du service s'ils n'existent pas.
// Un compte déjà présent n'est jamais écrasé (un mot de passe modifié est conservé).
const DEMO_ACCOUNTS = [
  { name: 'Bibliothécaire', email: 'souleymane.sanokho1@unchk.edu.sn', password: 'admin123', role: 'admin' },
  { name: 'Souleymane UNCHK', email: 'sanokho@bibliotheque.sn', password: 'membre123', role: 'member' },
];

async function createDemoAccounts() {
  for (const account of DEMO_ACCOUNTS) {
    const passwordHash = await bcrypt.hash(account.password, 10);
    const { rowCount } = await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [account.name, account.email, passwordHash, account.role]
    );
    if (rowCount) console.log(`Compte de démonstration créé : ${account.email} (${account.role})`);
  }
}

module.exports = createDemoAccounts;
