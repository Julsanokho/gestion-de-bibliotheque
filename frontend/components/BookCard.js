import Link from 'next/link';
import BookCover from './BookCover';

export default function BookCard({ book }) {
  const available = book.available_copies > 0;

  return (
    <Link href={`/livres/${book.id}`} className="book-card">
      <BookCover book={book} />
      <div className="book-card-body">
        {book.category && <span className="chip chip-small">{book.category}</span>}
        <h3>{book.title}</h3>
        <p className="muted">{book.author}</p>
        <span className={`badge ${available ? 'badge-success' : 'badge-muted'}`}>
          {available ? `${book.available_copies} disponible(s)` : 'Indisponible'}
        </span>
      </div>
    </Link>
  );
}
