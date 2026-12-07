'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../components/AuthProvider';
import Protected from '../../../components/Protected';
import { useToast } from '../../../components/ToastProvider';
import UserFormModal from '../../../components/UserFormModal';
import { api } from '../../../lib/api';
import { formatDate, initials } from '../../../lib/format';

const ROLE_FILTERS = [
  { value: 'all', label: 'Tous' },
  { value: 'admin', label: 'Administrateurs' },
  { value: 'member', label: 'Membres' },
];

function UsersAdmin() {
  const { user: currentUser, updateUser } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  // null : fenêtre fermée, {} : ajout, utilisateur : modification
  const [editing, setEditing] = useState(null);

  const loadUsers = useCallback(() => {
    api.getUsers().then(setUsers).catch((err) => toast.error(err.message));
  }, [toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleSave(data) {
    if (editing.id) {
      const saved = await api.updateUser(editing.id, data);
      if (saved.id === currentUser.id) updateUser(saved);
      toast.success(`Le compte de ${saved.name} a été modifié.`);
    } else {
      const saved = await api.createUser(data);
      toast.success(`Le compte de ${saved.name} a été créé.`);
    }
    setEditing(null);
    loadUsers();
  }

  async function handleDelete(user) {
    if (!window.confirm(`Supprimer le compte de ${user.name} ?`)) return;
    try {
      await api.deleteUser(user.id);
      toast.success(`Le compte de ${user.name} a été supprimé.`);
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const term = search.trim().toLowerCase();
  const visibleUsers = users.filter(
    (user) =>
      (roleFilter === 'all' || user.role === roleFilter) &&
      (user.name.toLowerCase().includes(term) || user.email.includes(term))
  );
  const adminCount = users.filter((user) => user.role === 'admin').length;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Gestion des utilisateurs</h1>
          <p className="muted">
            {users.length} compte(s), dont {adminCount} administrateur(s)
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          Ajouter un utilisateur
        </button>
      </div>

      <div className="filters card">
        <input
          type="search"
          className="search-input"
          placeholder="Rechercher un nom ou un e-mail…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="chips">
          {ROLE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              className={roleFilter === filter.value ? 'chip active' : 'chip'}
              onClick={() => setRoleFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Rôle</th>
              <th>Inscrit le</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visibleUsers.map((user) => {
              const isSelf = user.id === currentUser.id;
              return (
                <tr key={user.id}>
                  <td>
                    <div className="table-book">
                      <span className="avatar">{initials(user.name)}</span>
                      <div>
                        <span className="strong">{user.name}</span>
                        {isSelf && <span className="muted"> (vous)</span>}
                        <p className="muted">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${user.role === 'admin' ? 'badge-primary' : 'badge-muted'}`}>
                      {user.role === 'admin' ? 'Administrateur' : 'Membre'}
                    </span>
                  </td>
                  <td>{formatDate(user.created_at)}</td>
                  <td className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(user)}>Modifier</button>
                    {!isSelf && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(user)}>Supprimer</button>
                    )}
                  </td>
                </tr>
              );
            })}
            {visibleUsers.length === 0 && (
              <tr>
                <td colSpan="4" className="empty">Aucun utilisateur trouvé.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <UserFormModal
          user={editing.id ? editing : null}
          isSelf={editing.id === currentUser.id}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

export default function AdminUsersPage() {
  return (
    <Protected adminOnly>
      <UsersAdmin />
    </Protected>
  );
}
