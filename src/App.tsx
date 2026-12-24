import { useEffect, useState } from 'react';
import { Navbar, type RouteTab } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { NotesPage } from './pages/NotesPage';
import { NoteDetailPage } from './pages/NoteDetailPage';
import { PROFILE } from './data/profile';

type Route =
  | { view: 'home' }
  | { view: 'notes'; initialSubject?: string }
  | { view: 'note-detail'; slug: string };

function decodePathSegments(rawPath: string): string {
  return rawPath
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .join('/');
}

function parseHashRoute(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [rawPath, rawQuery] = raw.split('?');
  const cleaned = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

  if (cleaned === '/' || cleaned === '') {
    return { view: 'home' };
  }
  if (
    cleaned === '/notes' ||
    cleaned === '/notes/' ||
    cleaned === '/proofs' ||
    cleaned === '/proofs/'
  ) {
    const params = new URLSearchParams(rawQuery ?? '');
    const initialSubject = params.get('subject') ?? undefined;
    return { view: 'notes', initialSubject };
  }

  const detailMatch = cleaned.match(/^\/(?:notes|proofs)\/(.+?)\/?$/);
  if (detailMatch) {
    return { view: 'note-detail', slug: decodePathSegments(detailMatch[1]) };
  }

  return { view: 'home' };
}

function getInitialTheme(): 'light' | 'dark' {
  const attr = document.documentElement.getAttribute('data-theme');
  return attr === 'dark' ? 'dark' : 'light';
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHashRoute());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const activeTab: RouteTab = route.view === 'home' ? 'home' : 'notes';

  return (
    <div className="site-shell">
      <Navbar
        activeTab={activeTab}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
      />

      <main className="main-content">
        <div className="container">
          {route.view === 'home' && <HomePage />}
          {route.view === 'notes' && (
            <NotesPage initialSubject={route.initialSubject} />
          )}
          {route.view === 'note-detail' && <NoteDetailPage slug={route.slug} />}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            &copy; {new Date().getFullYear()} {PROFILE.name}
          </span>
          <a href={activeTab === 'home' ? '#/notes' : '#/'}>
            {activeTab === 'home' ? 'Study notes →' : 'Home →'}
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
