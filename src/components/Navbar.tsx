import { Moon, Sun } from 'lucide-react';
import { PROFILE } from '../data/profile';

export type RouteTab = 'home' | 'notes';

interface NavbarProps {
  activeTab: RouteTab;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Navbar({ activeTab, theme, onToggleTheme }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#/" className="brand">
          {PROFILE.name}
        </a>

        <div className="nav-right">
          <nav className="nav-links" aria-label="Main navigation">
            <a
              href="#/"
              className={`nav-link${activeTab === 'home' ? ' active' : ''}`}
            >
              Home
            </a>
            <a
              href="#/notes"
              className={`nav-link${activeTab === 'notes' ? ' active' : ''}`}
            >
              Notes
            </a>
          </nav>

          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
