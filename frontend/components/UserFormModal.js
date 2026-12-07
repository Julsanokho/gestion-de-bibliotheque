'use client';

import { useState } from 'react';
import Modal from './Modal';

export default function UserFormModal({ user, isSelf, onSave, onClose }) {
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'member',
    password: '',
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
      await onSave(form);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal title={user ? 'Modifier l\'utilisateur' : 'Ajouter un utilisateur'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="full">
            Nom complet
            <input value={form.name} onChange={update('name')} required />
          </label>
          <label className="full">
            Adresse e-mail
            <input type="email" value={form.email} onChange={update('email')} required />
          </label>
          <label>
            Rôle
            <select value={form.role} onChange={update('role')} disabled={isSelf}>
              <option value="member">Membre</option>
              <option value="admin">Administrateur</option>
            </select>
            {isSelf && <small className="muted">Vous ne pouvez pas changer votre propre rôle.</small>}
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              minLength={6}
              required={!user}
              placeholder={user ? 'Inchangé si vide' : ''}
            />
            <small className="muted">6 caractères minimum</small>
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
