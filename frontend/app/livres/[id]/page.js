'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import BookCover from '../../../components/BookCover';
import Modal from '../../../components/Modal';
import { useAuth } from '../../../components/AuthProvider';
import { useToast } from '../../../components/ToastProvider';
import { api } from '../../../lib/api';
import { LOAN_DURATION_DAYS, dueDateFromToday } from '../../../lib/format';

export default function BookPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [book, setBook] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadBook = useCallback(() => {
    api.getBook(id).then(setBook).catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  async function handleBorrow() {
    setSubmitting(true);
    try {
      await api.borrowBook(book.id);
      toast.success(`Emprunt confirmé : « ${book.title} » est à rendre le ${dueDateFromToday()}.`);
      setConfirming(false);
      loadBook();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <div className="empty-state">
        <h2>{error}</h2>
        <Link href="/catalogue" className="btn btn-primary">Retour au catalogue</Link>
      </div>
    );
  }

  if (!book) return <p className="page-loading">Chargement…</p>;

  const available = book.available_copies > 0;

  return (
    <>
      <nav className="breadcrumb">
        <Link href="/catalogue">Catalogue</Link>
        <span>/</span>
        <span>{book.title}</span>
      </nav>

      <div className="book-detail">
        <BookCover book={book} size="xl" />

        <div className="book-info">
          {book.category && <span className="chip">{book.category}</span>}
          <h1>{book.title}</h1>
          <p className="book-author">
            {book.author}
            {book.published_year && ` · ${book.published_year}`}
          </p>

          <p className="book-description">
            {book.description || 'Aucune description disponible pour ce livre.'}
          </p>

          <div className="availability card">
            <div>
              <strong className={available ? 'text-success' : 'text-muted'}>
                {available ? 'Disponible' : 'Indisponible pour le moment'}
              </strong>
              <p className="muted">
                {book.available_copies} exemplaire(s) disponible(s) sur {book.total_copies}
              </p>
            </div>

            {user ? (
              <button
                className="btn btn-primary btn-lg"
                disabled={!available}
                onClick={() => setConfirming(true)}
              >
                Emprunter ce livre
              </button>
            ) : (
              <Link href={`/connexion?next=/livres/${book.id}`} className="btn btn-primary btn-lg">
                Se connecter pour emprunter
              </Link>
            )}
          </div>
        </div>
      </div>

      {confirming && (
        <Modal title="Confirmer l'emprunt" onClose={() => setConfirming(false)}>
          <p>
            Vous empruntez <strong>{book.title}</strong> de {book.author}.
          </p>
          <p className="muted">
            Durée du prêt : {LOAN_DURATION_DAYS} jours — retour prévu le{' '}
            <strong>{dueDateFromToday()}</strong>.
          </p>
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setConfirming(false)}>Annuler</button>
            <button className="btn btn-primary" disabled={submitting} onClick={handleBorrow}>
              {submitting ? 'Validation…' : "Confirmer l'emprunt"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
