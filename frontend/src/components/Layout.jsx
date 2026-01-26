import React from 'react';
import { NavLink, Outlet, useParams, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Upload,
  BarChart3,
  SpellCheck,
  GraduationCap,
  MessageCircle,
  HelpCircle,
} from 'lucide-react';

function Layout() {
  const location = useLocation();

  // Extraire docId de l'URL si présent
  const getDocIdFromPath = () => {
    const match = location.pathname.match(/\/(dashboard|spelling|training|seb)\/(\d+)/);
    return match ? match[2] : null;
  };

  const currentDocId = getDocIdFromPath();

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo">
          <BookOpen size={28} />
          <span>DocQuest</span>
        </div>

        <nav>
          <div className="nav-section">
            <div className="nav-section-title">Mon Rapport</div>
            <NavLink
              to="/upload"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Upload size={20} />
              Importer
            </NavLink>
            <NavLink
              to="/training"
              className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith('/training/') ? 'active' : ''}`}
            >
              <GraduationCap size={20} />
              Mes rapports
            </NavLink>
          </div>

          {currentDocId && (
            <div className="nav-section">
              <div className="nav-section-title">Analyse</div>
              <NavLink
                to={`/dashboard/${currentDocId}`}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <BarChart3 size={20} />
                Tableau de bord
              </NavLink>
              <NavLink
                to={`/spelling/${currentDocId}`}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <SpellCheck size={20} />
                Orthographe
              </NavLink>
              <NavLink
                to={`/seb/${currentDocId}`}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <MessageCircle size={20} />
                Assistant SEB
              </NavLink>
              <NavLink
                to={`/training/${currentDocId}`}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <HelpCircle size={20} />
                Entrainement
              </NavLink>
            </div>
          )}
        </nav>

        <div style={{ marginTop: 'auto', fontSize: '0.75rem', color: 'var(--text-light)' }}>
          DocQuest v0.2.0
          <br />
          100% Local - RGPD
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
