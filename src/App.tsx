import { NavLink, Navigate, Route, Routes } from 'react-router';
import { HomePage } from './pages/Home';
import { MineEditPage, MineListPage } from './pages/Mine';
import { PracticeListPage, PracticePage } from './pages/Practice';
import { StitchListPage, StitchPage } from './pages/Stitches';
import { TracePage } from './pages/Trace';

const NAV = [
  { to: '/', label: 'Empezar', icon: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { to: '/puntos', label: 'Puntos', icon: 'M4 12c3-6 6 6 9 0s5-4 7-2M4 18h16' },
  { to: '/practicas', label: 'Prácticas', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v4l3 2' },
  { to: '/mios', label: 'Mis patrones', icon: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01' },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export default function App() {
  return (
    <div className="min-h-dvh pb-20 sm:pb-0">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-6 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 font-display text-lg">
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            Puntadas
          </NavLink>
          <nav className="hidden flex-1 gap-1 sm:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm ${isActive ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:text-ink'}`}
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/puntos" element={<StitchListPage />} />
          <Route path="/puntos/:id" element={<StitchPage />} />
          <Route path="/practicas" element={<PracticeListPage />} />
          <Route path="/practicas/:id" element={<PracticePage />} />
          <Route path="/practicas/:id/calcar" element={<TracePage />} />
          <Route path="/mios" element={<MineListPage />} />
          <Route path="/mios/:id/editar" element={<MineEditPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Barra inferior en móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-paper/95 backdrop-blur sm:hidden">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'font-medium text-accent' : 'text-muted'}`}
          >
            <Icon d={n.icon} />
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
