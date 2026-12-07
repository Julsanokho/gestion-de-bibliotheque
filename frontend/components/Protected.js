'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from './AuthProvider';

// Affiche la page uniquement pour un utilisateur connecté (et administrateur si adminOnly)
export default function Protected({ adminOnly = false, children }) {
  const { user, ready, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && !user) router.replace(`/connexion?next=${encodeURIComponent(pathname)}`);
  }, [ready, user, router, pathname]);

  if (!ready || !user) return <p className="page-loading">Chargement…</p>;

  if (adminOnly && !isAdmin) {
    return (
      <div className="empty-state">
        <h2>Accès réservé</h2>
        <p className="muted">Cette page est réservée aux administrateurs de la bibliothèque.</p>
        <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
      </div>
    );
  }

  return children;
}
