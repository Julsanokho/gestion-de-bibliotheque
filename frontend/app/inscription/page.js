'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../../components/AuthProvider';
import { useToast } from '../../components/ToastProvider';
import { api } from '../../lib/api';

export default function RegisterPage() {
  const { login } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Les deux mots de passe ne correspondent pas');
      return;
    }

    setSubmitting(true);
    try {
      const session = await api.register({
        name: form.name,
        email: form.email,
        password: form.password,
      });
      login(session);
      toast.success('Votre compte a été créé. Bienvenue !');
      router.push('/catalogue');
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card card" onSubmit={handleSubmit}>
        <h1>Créer un compte</h1>
        <p className="muted">Rejoignez la bibliothèque et empruntez vos premiers livres.</p>

        <label>
          Nom complet
          <input value={form.name} onChange={update('name')} autoComplete="name" required />
        </label>
        <label>
          Adresse e-mail
          <input type="email" value={form.email} onChange={update('email')} autoComplete="email" required />
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            value={form.password}
            onChange={update('password')}
            autoComplete="new-password"
            minLength={6}
            required
          />
          <small className="muted">6 caractères minimum</small>
        </label>
        <label>
          Confirmer le mot de passe
          <input
            type="password"
            value={form.confirm}
            onChange={update('confirm')}
            autoComplete="new-password"
            required
          />
        </label>

        {error && <p className="alert alert-error">{error}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Création…' : 'Créer mon compte'}
        </button>

        <p className="auth-switch">
          Déjà inscrit ? <Link href="/connexion">Se connecter</Link>
        </p>
      </form>
    </div>
  );
}
