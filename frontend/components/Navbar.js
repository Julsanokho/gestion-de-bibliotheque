'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { initials } from '../lib/format';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

function BookIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Ferme les menus à chaque changement de page
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  // Ferme le menu utilisateur quand on clique ailleurs
  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const links = [
    { href: '/', label: 'Accueil' },
    { href: '/catalogue', label: 'Catalogue' },
  ];
  if (user) links.push({ href: '/emprunts', label: isAdmin ? 'Emprunts' : 'Mes emprunts' });
  if (isAdmin) {
    links.push({ href: '/admin/livres', label: 'Livres' });
    links.push({ href: '/admin/utilisateurs', label: 'Utilisateurs' });
  }

  function isActive(href) {
    if (href === '/') return pathname === '/';
    if (href === '/catalogue') return pathname === '/catalogue' || pathname.startsWith('/livres');
    return pathname.startsWith(href);
  }

  function handleLogout() {
    logout();
    toast.success('Vous êtes déconnecté. À bientôt !');
    router.push('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link href="/" className="brand">
          <span className="brand-icon"><BookIcon /></span>
          Bibliothèque
        </Link>

        <nav className={mobileOpen ? 'nav-links open' : 'nav-links'}>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={isActive(link.href) ? 'nav-link active' : 'nav-link'}
            >
              {link.label}
            </Link>
          ))}

          {/* Actions du compte dans le menu mobile */}
          <div className="nav-mobile-account">
            {user ? (
              <>
                <Link href="/profil" className="nav-link">Mon profil</Link>
                <button className="nav-link" onClick={handleLogout}>Se déconnecter</button>
              </>
            ) : (
              <>
                <Link href="/connexion" className="nav-link">Se connecter</Link>
                <Link href="/inscription" className="nav-link">Créer un compte</Link>
              </>
            )}
          </div>
        </nav>

        <div className="nav-account">
          {user ? (
            <div className="user-menu" ref={menuRef}>
              <button className="user-button" onClick={() => setMenuOpen(!menuOpen)}>
                <span className="avatar">{initials(user.name)}</span>
                <span className="user-name">{user.name}</span>
                <span className="caret">▾</span>
              </button>

              {menuOpen && (
                <div className="dropdown">
                  <div className="dropdown-header">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <Link href="/profil" className="dropdown-item">Mon profil</Link>
                  <Link href="/emprunts" className="dropdown-item">
                    {isAdmin ? 'Tous les emprunts' : 'Mes emprunts'}
                  </Link>
                  {isAdmin && (
                    <>
                      <Link href="/admin/livres" className="dropdown-item">Gestion des livres</Link>
                      <Link href="/admin/utilisateurs" className="dropdown-item">Gestion des utilisateurs</Link>
                    </>
                  )}
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    Se déconnecter
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/connexion" className="btn btn-ghost">Se connecter</Link>
              <Link href="/inscription" className="btn btn-primary">Créer un compte</Link>
            </>
          )}
        </div>

        <button
          className="burger"
          aria-label="Ouvrir le menu"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
