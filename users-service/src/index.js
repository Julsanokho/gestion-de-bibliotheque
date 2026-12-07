const express = require('express');
const authRouter = require('./auth.routes');
const usersRouter = require('./users.routes');
const createDemoAccounts = require('./seed');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ service: 'users-service', status: 'ok' });
});

app.use('/auth', authRouter);
app.use('/users', usersRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable' });
});

app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
});

createDemoAccounts()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`users-service démarré sur le port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Impossible de créer les comptes de démonstration :', err.message);
    process.exit(1);
  });
