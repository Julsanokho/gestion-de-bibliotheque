const BOOKS_SERVICE_URL = process.env.BOOKS_SERVICE_URL || 'http://localhost:3001';

async function updateStock(bookId, delta) {
  let res;
  try {
    res = await fetch(`${BOOKS_SERVICE_URL}/books/${bookId}/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta }),
    });
  } catch {
    const error = new Error('Le service des livres est indisponible');
    error.status = 503;
    throw error;
  }

  const body = await res.json();
  return { ok: res.ok, status: res.status, body };
}

module.exports = {
  borrowCopy: (bookId) => updateStock(bookId, -1),
  returnCopy: (bookId) => updateStock(bookId, 1),
};
