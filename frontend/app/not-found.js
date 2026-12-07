import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="empty-state">
      <span className="big-code">404</span>
      <h2>Page introuvable</h2>
      <p className="muted">La page que vous cherchez n&apos;existe pas ou a été déplacée.</p>
      <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
    </div>
  );
}
