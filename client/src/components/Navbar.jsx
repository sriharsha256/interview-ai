import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        <span className="brand-mark" aria-hidden="true">IA</span>
        Interview&nbsp;AI
      </Link>
      <nav className="nav-links">
        {user ? (
          <>
            <NavLink to="/dashboard">My Reports</NavLink>
            <NavLink to="/reports/new">New Analysis</NavLink>
            <span className="nav-user">Hi, {user.name.split(' ')[0]}</span>
            <button type="button" className="btn btn-ghost" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <Link to="/register" className="btn btn-primary btn-small">Get started</Link>
          </>
        )}
      </nav>
    </header>
  );
}
