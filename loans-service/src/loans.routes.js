const { Router } = require('express');
const db = require('./db');
const booksClient = require('./booksClient');

const router = Router();
const LOAN_DURATION_DAYS = 14;
const MAX_ACTIVE_LOANS = 3;

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function findLoan(id) {
  const { rows } = await db.query('SELECT * FROM loans WHERE id = $1', [id]);
  return rows[0];
}

// L'API Gateway vérifie le jeton et transmet l'utilisateur dans les en-têtes x-user-*
router.use((req, res, next) => {
  const id = Number(req.get('x-user-id'));
  if (!id) return res.status(401).json({ error: 'Authentification requise' });

  req.user = {
    id,
    name: decodeURIComponent(req.get('x-user-name') || ''),
    isAdmin: req.get('x-user-role') === 'admin',
  };
  next();
});

// GET /loans  —  un membre ne voit que ses emprunts, l'administrateur les voit tous
// ?status=active (en cours) ou ?status=returned (rendus)
router.get('/', async (req, res) => {
  const conditions = [];
  const values = [];

  if (!req.user.isAdmin) {
    values.push(req.user.id);
    conditions.push(`user_id = $${values.length}`);
  }
  if (req.query.status === 'active') conditions.push('returned_at IS NULL');
  if (req.query.status === 'returned') conditions.push('returned_at IS NOT NULL');

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(`SELECT * FROM loans ${where} ORDER BY borrowed_at DESC`, values);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Identifiant invalide' });

  const loan = await findLoan(id);
  if (!loan || (!req.user.isAdmin && loan.user_id !== req.user.id)) {
    return res.status(404).json({ error: 'Emprunt introuvable' });
  }

  res.json(loan);
});

router.post('/', async (req, res) => {
  const bookId = parseId(req.body?.book_id);
  if (!bookId) return res.status(400).json({ error: 'book_id invalide' });

  const { rows: activeLoans } = await db.query(
    'SELECT book_id FROM loans WHERE user_id = $1 AND returned_at IS NULL',
    [req.user.id]
  );
  if (activeLoans.some((loan) => loan.book_id === bookId)) {
    return res.status(409).json({ error: 'Vous avez déjà un exemplaire de ce livre' });
  }
  if (activeLoans.length >= MAX_ACTIVE_LOANS) {
    return res.status(409).json({
      error: `Vous avez atteint la limite de ${MAX_ACTIVE_LOANS} emprunts en cours`,
    });
  }

  // Le service des livres vérifie la disponibilité et retire un exemplaire du stock
  const result = await booksClient.borrowCopy(bookId);
  if (!result.ok) return res.status(result.status).json(result.body);

  const book = result.body;
  try {
    const { rows } = await db.query(
      `INSERT INTO loans (user_id, borrower_name, book_id, book_title, book_author, due_date)
       VALUES ($1, $2, $3, $4, $5, CURRENT_DATE + $6::int)
       RETURNING *`,
      [req.user.id, req.user.name, book.id, book.title, book.author, LOAN_DURATION_DAYS]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    // L'emprunt n'a pas pu être enregistré : on rend l'exemplaire
    await booksClient.returnCopy(bookId).catch(() => {});
    throw err;
  }
});

router.patch('/:id/return', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Identifiant invalide' });

  const loan = await findLoan(id);
  if (!loan || (!req.user.isAdmin && loan.user_id !== req.user.id)) {
    return res.status(404).json({ error: 'Emprunt introuvable' });
  }
  if (loan.returned_at) return res.status(409).json({ error: 'Ce livre a déjà été rendu' });

  const result = await booksClient.returnCopy(loan.book_id);
  if (!result.ok) return res.status(result.status).json(result.body);

  const { rows } = await db.query(
    'UPDATE loans SET returned_at = NOW() WHERE id = $1 RETURNING *',
    [id]
  );
  res.json(rows[0]);
});

module.exports = router;
