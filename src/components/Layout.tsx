import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { isSupabaseConfigured } from '../data';

/** App shell: top navigation bar and routed page content. */
export function Layout() {
  const { user, signOut } = useStore();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden />
          Mation&nbsp;Agile
        </Link>
        {!isSupabaseConfigured && (
          <span className="demo-badge" title="No Supabase credentials configured">
            demo mode
          </span>
        )}
        <div className="spacer" />
        {user && (
          <div className="user-menu">
            <span className="user-email">{user.email}</span>
            <button className="btn btn-ghost" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        )}
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
