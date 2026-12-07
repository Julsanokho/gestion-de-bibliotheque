'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import BookCover from '../../components/BookCover';
import Protected from '../../components/Protected';
import { useAuth } from '../../components/AuthProvider';
import { useToast } from '../../components/ToastProvider';
import { api } from '../../lib/api';
import { formatDate, formatDay, loanStatus } from '../../lib/format';

const TABS = [
  { value: 'all', label: 'Tous' },
  { value: 'active', label: 'En cours' },
  { value: 'overdue', label: 'En retard' },
  { value: 'returned', label: 'Rendus' },
];

const STATUS_BADGES = {
  active: { label: 'En cours', className: 'badge-success' },
  overdue: { label: 'En retard', className: 'badge-danger' },
  returned: { label: 'Rendu', className: 'badge-muted' },
};

function LoansList() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  const loadLoans = useCallback(() => {
    api.getLoans()
      .then(setLoans)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    loadLoans();
  }, [loadLoans]);

  async function handleReturn(loan) {
    try {
      await api.returnLoan(loan.id);
      toast.success(`« ${loan.book_title} » a bien été rendu. Merci !`);
      loadLoans();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const count = (status) => loans.filter((loan) => loanStatus(loan) === status).length;
  const visibleLoans = tab === 'all' ? loans : loans.filter((loan) => loanStatus(loan) === tab);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{isAdmin ? 'Tous les emprunts' : 'Mes emprunts'}</h1>
          <p className="muted">
            {isAdmin
              ? 'Suivi des emprunts de tous les membres'
              : 'Retrouvez vos livres empruntés et vos retours'}
          </p>
        </div>
        <Link href="/catalogue" className="btn btn-primary">Emprunter un livre</Link>
      </div>

      <div className="stats stats-small">
        <div className="stat card"><strong>{count('active')}</strong><span>En cours</span></div>
        <div className="stat card stat-danger"><strong>{count('overdue')}</strong><span>En retard</span></div>
        <div className="stat card"><strong>{count('returned')}</strong><span>Rendus</span></div>
      </div>

      <div className="tabs">
        {TABS.map((item) => (
          <button
            key={item.value}
            className={tab === item.value ? 'tab active' : 'tab'}
            onClick={() => setTab(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && <p className="page-loading">Chargement…</p>}

      {!loading && visibleLoans.length === 0 && (
        <div className="empty-state">
          <h2>Aucun emprunt</h2>
          <p className="muted">Les emprunts apparaîtront ici.</p>
          <Link href="/catalogue" className="btn btn-primary">Parcourir le catalogue</Link>
        </div>
      )}

      <div className="loan-list">
        {visibleLoans.map((loan) => {
          const status = STATUS_BADGES[loanStatus(loan)];
          return (
            <div key={loan.id} className="loan-item card">
              <BookCover book={{ id: loan.book_id, title: loan.book_title }} size="sm" />

              <div className="loan-info">
                <Link href={`/livres/${loan.book_id}`} className="loan-title">{loan.book_title}</Link>
                <p className="muted">{loan.book_author}</p>
                {isAdmin && <p className="loan-borrower">Emprunté par {loan.borrower_name}</p>}
              </div>

              <div className="loan-dates">
                <span>Emprunté le {formatDate(loan.borrowed_at)}</span>
                {loan.returned_at ? (
                  <span>Rendu le {formatDate(loan.returned_at)}</span>
                ) : (
                  <span>À rendre le <strong>{formatDay(loan.due_date)}</strong></span>
                )}
              </div>

              <span className={`badge ${status.className}`}>{status.label}</span>

              <div className="loan-action">
                {!loan.returned_at && (
                  <button className="btn btn-ghost btn-sm" onClick={() => handleReturn(loan)}>
                    {isAdmin ? 'Enregistrer le retour' : 'Rendre'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function LoansPage() {
  return (
    <Protected>
      <LoansList />
    </Protected>
  );
}
