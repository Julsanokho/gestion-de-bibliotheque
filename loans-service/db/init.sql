-- book_id et user_id font référence aux données du books-service et du users-service.
-- Pas de clé étrangère possible : chaque service a sa propre base.
-- Le titre, l'auteur et le nom de l'emprunteur sont recopiés au moment de l'emprunt.
CREATE TABLE IF NOT EXISTS loans (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL,
  borrower_name VARCHAR(255) NOT NULL,
  book_id       INTEGER NOT NULL,
  book_title    VARCHAR(255) NOT NULL,
  book_author   VARCHAR(255) NOT NULL,
  borrowed_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date      DATE NOT NULL,
  returned_at   TIMESTAMPTZ
);
