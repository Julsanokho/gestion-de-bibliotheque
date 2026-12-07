import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <strong>Bibliothèque</strong>
          <p>Projet opérationnel — Master 2 IL — UN-CHK</p>
        </div>
        <nav>
          <Link href="/">Accueil</Link>
          <Link href="/catalogue">Catalogue</Link>
          <Link href="/emprunts">Mes emprunts</Link>
          <Link href="/profil">Mon profil</Link>
        </nav>
      </div>
    </footer>
  );
}
