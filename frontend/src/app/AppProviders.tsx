import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { type Api, type ApiOptions, createApi } from "../api/client";
import type { Session, User } from "../api/types";

export const SESSION_STORAGE_KEY = "box-office.session";

function readStoredSession(): Session | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? "null");
    const session = stored as Partial<Session> | null;
    return session?.token && session.user ? (session as Session) : null;
  } catch {
    return null;
  }
}

interface AuthContextValue {
  user: User | null;
  signIn: (session: Session) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ApiContext = createContext<Api | null>(null);

interface AppProvidersProps {
  children: ReactNode;
  /** Builds the API client. Tests pass a factory that returns a fake. */
  apiFactory?: (options: ApiOptions) => Api;
}

/**
 * Owns the signed-in session (kept in localStorage so a refresh does not
 * sign the user out) and the API client, which reads the current token
 * from it and signs the user out if the server rejects that token.
 */
export function AppProviders({ children, apiFactory = createApi }: AppProvidersProps) {
  const [session, setSession] = useState<Session | null>(readStoredSession);
  // The API client needs the token of the *latest* session at call time,
  // including in the same tick as signing in, so it reads it from a ref.
  const latestSession = useRef(session);

  const signIn = useCallback((next: Session) => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
    latestSession.current = next;
    setSession(next);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    latestSession.current = null;
    setSession(null);
  }, []);

  const [api] = useState(() =>
    apiFactory({
      getToken: () => latestSession.current?.token,
      onUnauthorized: signOut,
    }),
  );

  const auth = useMemo(
    () => ({ user: session?.user ?? null, signIn, signOut }),
    [session, signIn, signOut],
  );

  return (
    <AuthContext.Provider value={auth}>
      <ApiContext.Provider value={api}>{children}</ApiContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AppProviders>.");
  return value;
}

export function useApi(): Api {
  const value = useContext(ApiContext);
  if (!value) throw new Error("useApi must be used inside <AppProviders>.");
  return value;
}
