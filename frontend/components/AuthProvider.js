'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { clearSession, getToken, loadSession, saveSession } from '../lib/session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = loadSession();
    if (session) {
      setUser(session.user);
      // Vérifie que le jeton est toujours valide et rafraîchit les infos du profil
      api.getMe()
        .then((freshUser) => {
          saveSession(session.token, freshUser);
          setUser(freshUser);
        })
        .catch(() => {});
    }
    setReady(true);
  }, []);

  function login({ token, user: loggedUser }) {
    saveSession(token, loggedUser);
    setUser(loggedUser);
  }

  // Met à jour le nom ou l'e-mail affichés après une modification du compte
  function updateUser(updatedUser) {
    saveSession(getToken(), updatedUser);
    setUser(updatedUser);
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  const value = { user, ready, isAdmin: user?.role === 'admin', login, updateUser, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
