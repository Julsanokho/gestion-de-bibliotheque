const { Router } = require('express');
const db = require('./db');

const router = Router();

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function validateBook({ title, author, published_year, total_copies }) {
  if (!title?.trim()) return 'Le titre est obligatoire';
  if (!author?.trim()) return "L'auteur est obligatoire";
  if (published_year != null && !Number.isInteger(published_year)) {
    return "L'année de publication doit être un nombre entier";
  }
  if (!Number.isInteger(total_copies) || total_copies < 1) {
    return "Le nombre d'exemplaires doit être un entier supérieur à 0";
  }
  return null;
}

function cleanText(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

// Valeurs dans l'ordre des colonnes : title, author, category, published_year, description
function bookValues(data) {
  return [
    data.title.trim(),
    data.author.trim(),
    cleanText(data.category),
    data.published_year ?? null,
    cleanText(data.description),
  ];
}

async function findBook(id) {
  const { rows } = await db.query('SELECT * FROM books WHERE id = $1', [id]);
  return rows[0];
}

// GET /books  —  ?available=true pour ne garder que les livres empruntables
router.get('/', async (req, res) => {
  const where = req.query.available === 'true' ? 'WHERE available_copies > 0' : '';
  const { rows } = await db.query(`SELECT * FROM books ${where} ORDER BY title`);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Identifiant invalide' });

  const book = await findBook(id);
  if (!book) return res.status(404).json({ error: 'Livre introuvable' });

  res.json(book);
});

router.post('/', async (req, res) => {
  const data = { total_copies: 1, ...req.body };
  const error = validateBook(data);
  if (error) return res.status(400).json({ error });

  const { rows } = await db.query(
    `INSERT INTO books (title, author, category, published_year, description, total_copies, available_copies)
     VALUES ($1, $2, $3, $4, $5, $6, $6)
     RETURNING *`,
    [...bookValues(data), data.total_copies]
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Identifiant invalide' });

  const data = req.body ?? {};
  const error = validateBook(data);
  if (error) return res.status(400).json({ error });

  const book = await findBook(id);
  if (!book) return res.status(404).json({ error: 'Livre introuvable' });

  const borrowed = book.total_copies - book.available_copies;
  if (data.total_copies < borrowed) {
    return res.status(409).json({
      error: `Impossible : ${borrowed} exemplaire(s) de ce livre sont actuellement empruntés`,
    });
  }

  const { rows } = await db.query(
    `UPDATE books
     SET title = $1, author = $2, category = $3, published_year = $4, description = $5,
         total_copies = $6, available_copies = $7
     WHERE id = $8
     RETURNING *`,
    [...bookValues(data), data.total_copies, data.total_copies - borrowed, id]
  );
  res.json(rows[0]);
});

// Utilisé par le service des emprunts : delta = -1 (emprunt) ou +1 (retour)
router.patch('/:id/stock', async (req, res) => {
  const id = parseId(req.params.id);
  const delta = req.body?.delta;
  if (!id) return res.status(400).json({ error: 'Identifiant invalide' });
  if (delta !== 1 && delta !== -1) {
    return res.status(400).json({ error: 'delta doit valoir 1 ou -1' });
  }

  const { rows } = await db.query(
    `UPDATE books
     SET available_copies = available_copies + $1
     WHERE id = $2 AND available_copies + $1 BETWEEN 0 AND total_copies
     RETURNING *`,
    [delta, id]
  );
  if (rows.length) return res.json(rows[0]);

  if (!(await findBook(id))) return res.status(404).json({ error: 'Livre introuvable' });

  const message = delta < 0
    ? "Aucun exemplaire disponible pour ce livre"
    : 'Tous les exemplaires de ce livre sont déjà en rayon';
  res.status(409).json({ error: message });
});

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Identifiant invalide' });

  const book = await findBook(id);
  if (!book) return res.status(404).json({ error: 'Livre introuvable' });
  if (book.available_copies < book.total_copies) {
    return res.status(409).json({ error: 'Ce livre a des exemplaires en cours d\'emprunt' });
  }

  await db.query('DELETE FROM books WHERE id = $1', [id]);
  res.status(204).end();
});

module.exports = router;
