import { useState, useCallback } from 'react';
import { NavLink } from 'react-router';
import './Nav.css';

const primaryLinks = [
  { to: '/shape', label: 'Priorities' },
  { to: '/river', label: 'Currents' },
  { to: '/map', label: 'World Stage' },
  { to: '/web', label: 'Connections' },
] as const;

const secondaryLinks = [
  { to: '/speeches', label: 'Speeches' },
  { to: '/stats', label: 'Trends' },
  { to: '/compare', label: 'Compare' },
  { to: '/data', label: 'Data' },
] as const;

export function Nav() {
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleMenu = useCallback(() => {
    setMenuOpen((prev) => !prev);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  return (
    <nav className="nav" role="navigation" aria-label="Main navigation">
      <div className="nav-inner">
        <NavLink to="/" className="nav-brand" onClick={closeMenu}>
          SOTU Explorer
        </NavLink>

        <button
          className="nav-toggle"
          onClick={toggleMenu}
          aria-expanded={menuOpen}
          aria-controls="nav-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          <span className={`nav-toggle-bar ${menuOpen ? 'nav-toggle-bar--open' : ''}`} />
        </button>

        <div
          id="nav-menu"
          className={`nav-menu ${menuOpen ? 'nav-menu--open' : ''}`}
        >
          <ul className="nav-links nav-links--primary">
            {primaryLinks.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `nav-link ${isActive ? 'nav-link--active' : ''}`
                  }
                  onClick={closeMenu}
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>

          <ul className="nav-links nav-links--secondary">
            {secondaryLinks.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `nav-link nav-link--secondary ${isActive ? 'nav-link--active' : ''}`
                  }
                  onClick={closeMenu}
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}
