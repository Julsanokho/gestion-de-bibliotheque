'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import BookCover from '../../../components/BookCover';
import BookFormModal from '../../../components/BookFormModal';
import Protected from '../../../components/Protected';
import { useToast } from '../../../components/ToastProvider';
import { api } from '../../../lib/api';

function BooksAdmin() {
  const toast = useToast();
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  // null : fenêtre fermée, {} : ajout, livre : modification
  const [editing, setEditing] = useState(null);

  const loadBooks = useCallback(() => {
    api.getBooks().then(setBooks).catch((err) => toast.error(err.message));
  }, [toast]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  async function handleSave(data) {
    if (editing.id) {
      await api.updateBook(editing.id, data);
      toast.success(`« ${data.title} » a été modifié.`);
    } else {
      await api.createBook(data);
      toast.success(`« ${data.title} » a été ajouté au catalogue.`);
    }
    setEditing(null);
    loadBooks();
  }

  async function handleDelete(book) {
    if (!window.confirm(`Supprimer « ${book.title} » du catalogue ?`)) return;
    try {
      await api.deleteBook(book.id);
      toast.success(`« ${book.title} » a été supprimé.`);
      loadBooks();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const term = search.trim().toLowerCase();
  const visibleBooks = books.filter(
    (book) => book.title.toLowerCase().includes(term) || book.author.toLowerCase().includes(term)
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Gestion des livres</h1>
          <p className="muted">{books.length} titre(s) au catalogue</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          Ajouter un livre
        </button>
      </div>

      <div className="filters card">
        <input
          type="search"
          className="search-input"
          placeholder="Rechercher un titre ou un auteur…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Livre</th>
              <th>Catégorie</th>
              <th>Année</th>
              <th>Disponibles</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visibleBooks.map((book) => (
              <tr key={book.id}>
                <td>
                  <div className="table-book">
                    <BookCover book={book} size="xs" />
                    <div>
                      <Link href={`/livres/${book.id}`} className="strong">{book.title}</Link>
                      <p className="muted">{book.author}</p>
                    </div>
                  </div>
                </td>
                <td>{book.category ?? '—'}</td>
                <td>{book.published_year ?? '—'}</td>
                <td>
                  <span className={`badge ${book.available_copies > 0 ? 'badge-success' : 'badge-muted'}`}>
                    {book.available_copies} / {book.total_copies}
                  </span>
                </td>
                <td className="actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(book)}>Modifier</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(book)}>Supprimer</button>
                </td>
              </tr>
            ))}
            {visibleBooks.length === 0 && (
              <tr>
                <td colSpan="5" className="empty">Aucun livre trouvé.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <BookFormModal
          book={editing.id ? editing : null}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

export default function AdminBooksPage() {
  return (
    <Protected adminOnly>
      <BooksAdmin />
    </Protected>
  );
}
