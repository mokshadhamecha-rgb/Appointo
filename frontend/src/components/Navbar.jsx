
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const token = localStorage.getItem('appointo_token');

  const linkClass = ({ isActive }) =>
    isActive ? 'nav-link active' : 'nav-link';

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    localStorage.removeItem('appointo_token');
    window.location.href = '/login';
  };

  return (
    <header className="navbar">
      <div className="container nav-inner">

        <NavLink to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark">A</span>
          <span>Appointo</span>
        </NavLink>

        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <div className={`navbar-content ${menuOpen ? 'menu-open' : ''}`}>
          <nav className="nav-main-links">
            <NavLink to="/explore" className={linkClass} onClick={closeMenu}>
              Explore
            </NavLink>

            <NavLink to="/bookings" className={linkClass} onClick={closeMenu}>
              My Bookings
            </NavLink>

            <NavLink to="/dashboard" className={linkClass} onClick={closeMenu}>
              Owner Dashboard
            </NavLink>
          </nav>

          <div className="nav-actions">
            <NavLink
              to="/add-business"
              className="btn btn-primary"
              onClick={closeMenu}
            >
              List Your Business
            </NavLink>

            {token ? (
              <button className="btn btn-primary" onClick={handleLogout}>
                Logout
              </button>
            ) : (
              <NavLink
                to="/login"
                className="btn btn-primary"
                onClick={closeMenu}
              >
                Login
              </NavLink>
            )}
          </div>
        </div>

      </div>
    </header>
  );
}
