const DATE_FORMAT = { day: 'numeric', month: 'long', year: 'numeric' };

export const LOAN_DURATION_DAYS = 14;

export function formatDate(value) {
  return new Date(value).toLocaleDateString('fr-FR', DATE_FORMAT);
}

// Les dates sans heure arrivent au format "AAAA-MM-JJ"
export function formatDay(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('fr-FR', DATE_FORMAT);
}

export function dueDateFromToday() {
  const date = new Date();
  date.setDate(date.getDate() + LOAN_DURATION_DAYS);
  return date.toLocaleDateString('fr-FR', DATE_FORMAT);
}

export function loanStatus(loan) {
  if (loan.returned_at) return 'returned';
  const today = new Date().toLocaleDateString('en-CA'); // AAAA-MM-JJ
  return loan.due_date < today ? 'overdue' : 'active';
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}
