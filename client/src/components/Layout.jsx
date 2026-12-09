import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { PipelineMark } from './PipelineMark.jsx';

/** The frame around every logged-in page: top bar plus the current page. */
export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/" className="wordmark">
            <PipelineMark />
            InternTrack
          </Link>
          <nav className="topnav" aria-label="Main">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/applications">Applications</NavLink>
          </nav>
          <div className="topbar__user">
            <span className="topbar__name">{user.name}</span>
            <button type="button" className="button button--quiet" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="page">
        <Outlet />
      </main>
    </div>
  );
}
