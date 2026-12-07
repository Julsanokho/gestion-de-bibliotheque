// Couverture générée à partir de l'identifiant du livre (pas d'images à stocker)
const COLORS = [
  ['#1e5a8a', '#0f3557'],
  ['#9a3b2e', '#5e2018'],
  ['#2f6b4f', '#173b2a'],
  ['#7a5c1e', '#4a370f'],
  ['#5b3f86', '#33224f'],
  ['#2b6c7a', '#163e47'],
  ['#8a2f5b', '#521a35'],
];

// Les petites vignettes n'ont pas la place pour le texte : on affiche l'initiale du titre
const SMALL_SIZES = ['xs', 'sm'];

export default function BookCover({ book, size = 'md' }) {
  const [from, to] = COLORS[book.id % COLORS.length];

  return (
    <div className={`cover cover-${size}`} style={{ background: `linear-gradient(150deg, ${from}, ${to})` }}>
      {SMALL_SIZES.includes(size) ? (
        <span className="cover-initial">{book.title.charAt(0)}</span>
      ) : (
        <>
          <span className="cover-title">{book.title}</span>
          <span className="cover-author">{book.author}</span>
        </>
      )}
    </div>
  );
}
