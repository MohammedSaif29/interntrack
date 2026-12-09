import { useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth.js';
import { setUnauthorizedHandler } from '../api/client.js';
import { AuthContext } from './authContext.js';

/**
 * Knows who is logged in. The session cookie is httpOnly, so JavaScript can't read it;
 * instead, on first load we ask the server with GET /api/auth/me.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let ignore = false;
    authApi
      .me()
      .then((me) => {
        if (!ignore) setUser(me);
      })
      .catch(() => {
        // 401 here just means nobody is logged in yet.
      })
      .finally(() => {
        if (!ignore) setChecking(false);
      });

    // If any later request finds the session has expired, show the login page.
    setUnauthorizedHandler(() => setUser(null));

    return () => {
      ignore = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      checking,
      async login(credentials) {
        setUser(await authApi.login(credentials));
      },
      async register(details) {
        setUser(await authApi.register(details));
      },
      async logout() {
        try {
          await authApi.logout();
        } finally {
          setUser(null);
        }
      },
    }),
    [user, checking],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
