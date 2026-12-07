'use client';

import { useEffect, useState } from 'react';
import BookCard from '../../components/BookCard';
import { api } from '../../lib/api';

export default function CataloguePage() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  useEffect(() => {
    api.getBooks(onlyAvailable)
      .then(setBooks)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [onlyAvailable]);

  const categories = [...new Set(books.map((book) => book.category).filter(Boolean))].sort();
  const term = search.trim().toLowerCase();
  const visibleBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(term) || book.author.toLowerCase().includes(term);
    return matchesSearch && (!category || book.category === category);
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Catalogue</h1>
          <p className="muted">{visibleBooks.length} livre(s) affiché(s)</p>
        </div>
      </div>

      <div className="filters card">
        <input
          type="search"
          className="search-input"
          placeholder="Rechercher un titre ou un auteur…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="chips">
          <button className={!category ? 'chip active' : 'chip'} onClick={() => setCategory('')}>
            Toutes
          </button>
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? 'chip active' : 'chip'}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          Disponibles uniquement
        </label>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {loading && <p className="page-loading">Chargement du catalogue…</p>}

      {!loading && visibleBooks.length === 0 && (
        <div className="empty-state">
          <h2>Aucun livre trouvé</h2>
          <p className="muted">Essayez une autre recherche ou une autre catégorie.</p>
        </div>
      )}

      <div className="book-grid">
        {visibleBooks.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </>
  );
}
