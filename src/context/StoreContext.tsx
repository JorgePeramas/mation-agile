import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { DataStore } from '../data/store';
import type { AuthUser } from '../data/store';
import { getStore } from '../data';

interface StoreContextValue {
  store: DataStore;
  user: AuthUser | null;
  loadingUser: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

interface ProviderProps {
  children: ReactNode;
  /** Override the store (used by tests). Defaults to the app's configured store. */
  store?: DataStore;
}

export function StoreProvider({ children, store: injected }: ProviderProps) {
  const store = useMemo(() => injected ?? getStore(), [injected]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    let active = true;
    store
      .getCurrentUser()
      .then((u) => active && setUser(u))
      .finally(() => active && setLoadingUser(false));
    return () => {
      active = false;
    };
  }, [store]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setUser(await store.signIn(email, password));
    },
    [store],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      setUser(await store.signUp(email, password));
    },
    [store],
  );

  const signOut = useCallback(async () => {
    await store.signOut();
    setUser(null);
  }, [store]);

  const value = useMemo(
    () => ({ store, user, loadingUser, signIn, signUp, signOut }),
    [store, user, loadingUser, signIn, signUp, signOut],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within a StoreProvider');
  return ctx;
}
