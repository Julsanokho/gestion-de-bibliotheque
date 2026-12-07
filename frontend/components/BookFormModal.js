'use client';

import { useState } from 'react';
import Modal from './Modal';

export default function BookFormModal({ book, onSave, onClose }) {
  const [form, setForm] = useState({
    title: book?.title ?? '',
    author: book?.author ?? '',
    category: book?.category ?? '',
    published_year: book?.published_year ?? '',
    total_copies: book?.total_copies ?? 1,
    description: book?.description ?? '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSave({
        ...form,
        published_year: form.published_year ? Number(form.published_year) : null,
        total_copies: Number(form.total_copies),
      });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal title={book ? 'Modifier le livre' : 'Ajouter un livre'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="full">
            Titre
            <input value={form.title} onChange={update('title')} required />
          </label>
          <label>
            Auteur
            <input value={form.author} onChange={update('author')} required />
          </label>
          <label>
            Catégorie
            <input value={form.category} onChange={update('category')} placeholder="Roman, Essai…" />
          </label>
          <label>
            Année de publication
            <input type="number" value={form.published_year} onChange={update('published_year')} />
          </label>
          <label>
            Nombre d&apos;exemplaires
            <input type="number" min="1" value={form.total_copies} onChange={update('total_copies')} required />
          </label>
          <label className="full">
            Description
            <textarea rows="3" value={form.description} onChange={update('description')} />
          </label>
        </div>

        {error && <p className="alert alert-error">{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
