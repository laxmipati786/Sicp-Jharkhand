import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { label } from '../constants';
import '../app.css';

const dash = ['/dashboard', 'Dashboard'];
const NAV = {
  citizen: [dash, ['/problems/new', 'Submit a problem'], ['/problems', 'My problems'], ['/projects', 'Projects on my problems']],
  university: [dash, ['/problems', 'Assigned challenges'], ['/proposals', 'My proposals'], ['/projects', 'My projects']],
  industry: [dash, ['/problems', 'Problems'], ['/projects', 'Projects to support']],
  government: [dash, ['/problems/new', 'Submit a problem'], ['/problems', 'All problems'], ['/proposals', 'Review proposals'], ['/projects', 'Projects']],
  admin: [dash, ['/problems/new', 'Submit a problem'], ['/problems', 'All problems'], ['/proposals', 'Review proposals'], ['/projects', 'Projects']],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  // Check for new notifications every 30 seconds
  useEffect(() => {
    let alive = true;
    const check = () =>
      api.get('/notifications').then((r) => alive && setUnread(r.data.unread)).catch(() => {});
    check();
    const id = setInterval(check, 30000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar--open' : ''}`}>
        <p className="sidebar__brand">SICP Jharkhand</p>
        <nav onClick={() => setMenuOpen(false)}>
          {NAV[user.role].map(([to, text]) => (
            <NavLink key={to} to={to} end={to === '/problems'} className="sidebar__link">
              {text}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__user">
          <strong>{user.name}</strong>
          <span>{label(user.role)}</span>
          <button className="button button--ghost button--small" onClick={logout}>Log out</button>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <button className="button button--ghost button--small menu-btn" onClick={() => setMenuOpen((v) => !v)}>
            Menu
          </button>
          <span />
          <button className="bell" onClick={() => navigate('/notifications')} aria-label={`Notifications, ${unread} unread`}>
            Notifications
            {unread > 0 && <span className="bell__count">{unread}</span>}
          </button>
        </header>
        <main className="page">
          <Outlet context={{ refreshUnread: () => api.get('/notifications').then((r) => setUnread(r.data.unread)) }} />
        </main>
      </div>
    </div>
  );
}
