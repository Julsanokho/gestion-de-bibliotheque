'use client';

import { useState } from 'react';
import Protected from '../../components/Protected';
import { useAuth } from '../../components/AuthProvider';
import { useToast } from '../../components/ToastProvider';
import { api } from '../../lib/api';
import { formatDate, initials } from '../../lib/format';

const EMPTY_FORM = { current: '', next: '', confirm: '' };

function PasswordForm() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.next !== form.confirm) {
      setError('Les deux nouveaux mots de passe ne correspondent pas');
      return;
    }

    setSubmitting(true);
    try {
      await api.changePassword({ current_password: form.current, new_password: form.next });
      toast.success('Votre mot de passe a été modifié.');
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card profile-card" onSubmit={handleSubmit}>
      <h2>Changer le mot de passe</h2>
      <label>
        Mot de passe actuel
        <input type="password" value={form.current} onChange={update('current')} autoComplete="current-password" required />
      </label>
      <label>
        Nouveau mot de passe
        <input type="password" value={form.next} onChange={update('next')} autoComplete="new-password" minLength={6} required />
        <small className="muted">6 caractères minimum</small>
      </label>
      <label>
        Confirmer le nouveau mot de passe
        <input type="password" value={form.confirm} onChange={update('confirm')} autoComplete="new-password" required />
      </label>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Enregistrement…' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}

function ProfileContent() {
  const { user, isAdmin } = useAuth();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Mon profil</h1>
          <p className="muted">Informations de votre compte</p>
        </div>
      </div>

      <div className="profile-grid">
        <div className="card profile-card profile-summary">
          <span className="avatar avatar-lg">{initials(user.name)}</span>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <span className={`badge ${isAdmin ? 'badge-primary' : 'badge-success'}`}>
            {isAdmin ? 'Administrateur' : 'Membre'}
          </span>
          {user.created_at && (
            <p className="muted small">Inscrit depuis le {formatDate(user.created_at)}</p>
          )}
        </div>

        <PasswordForm />
      </div>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Protected>
      <ProfileContent />
    </Protected>
  );
}
