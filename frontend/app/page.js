'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import BookCard from '../components/BookCard';
import BookCover from '../components/BookCover';
import { useAuth } from '../components/AuthProvider';
import { api } from '../lib/api';
import { LOAN_DURATION_DAYS } from '../lib/format';

const STEPS = [
  { title: 'Créez votre compte', text: 'Inscrivez-vous en quelques secondes avec votre adresse e-mail.' },
  { title: 'Choisissez un livre', text: 'Parcourez le catalogue, filtrez par catégorie et consultez les fiches.' },
  { title: 'Empruntez-le', text: `Le livre est à vous pendant ${LOAN_DURATION_DAYS} jours. Rendez-le depuis votre espace.` },
];

export default function HomePage() {
  const { user } = useAuth();
  const [books, setBooks] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getBooks().then(setBooks).catch((err) => setError(err.message));
  }, []);

  const stats = [
    { label: 'Titres au catalogue', value: books.length },
    { label: 'Exemplaires', value: books.reduce((sum, b) => sum + b.total_copies, 0) },
    { label: 'Disponibles maintenant', value: books.reduce((sum, b) => sum + b.available_copies, 0) },
    { label: 'Catégories', value: new Set(books.map((b) => b.category).filter(Boolean)).size },
  ];

  const latestBooks = [...books].sort((a, b) => b.id - a.id).slice(0, 4);
  const heroBooks = books.slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow">Bibliothèque en ligne</span>
          <h1>Trouvez votre prochain livre et empruntez-le en un clic</h1>
          <p>
            Consultez les livres disponibles, empruntez ceux qui vous intéressent et suivez vos
            retours depuis votre espace personnel.
          </p>
          <div className="hero-actions">
            <Link href="/catalogue" className="btn btn-primary btn-lg">Parcourir le catalogue</Link>
            {user ? (
              <Link href="/emprunts" className="btn btn-light btn-lg">Mes emprunts</Link>
            ) : (
              <Link href="/inscription" className="btn btn-light btn-lg">Créer un compte</Link>
            )}
          </div>
        </div>

        <div className="hero-books" aria-hidden="true">
          {heroBooks.map((book) => (
            <BookCover key={book.id} book={book} size="lg" />
          ))}
        </div>
      </section>

      {error && <p className="alert alert-error">{error}</p>}

      <section className="stats">
        {stats.map((stat) => (
          <div key={stat.label} className="stat card">
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </section>

      <section className="section">
        <h2 className="section-title">Comment ça marche ?</h2>
        <div className="steps">
          {STEPS.map((step, index) => (
            <div key={step.title} className="step card">
              <span className="step-number">{index + 1}</span>
              <h3>{step.title}</h3>
              <p className="muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Derniers ajouts</h2>
          <Link href="/catalogue" className="link">Voir tout le catalogue →</Link>
        </div>
        <div className="book-grid">
          {latestBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>
    </>
  );
}
