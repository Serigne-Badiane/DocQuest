import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  Upload,
  FileText,
  MessageSquare,
  GraduationCap,
  HelpCircle,
} from 'lucide-react';

function Layout() {
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo">
          <BookOpen size={28} />
          <span>DocQuest</span>
        </div>

        <nav>
          <div className="nav-section">
            <div className="nav-section-title">Professeur</div>
            <NavLink
              to="/teacher/upload"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Upload size={20} />
              Importer un rapport
            </NavLink>
            <NavLink
              to="/teacher/documents"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <FileText size={20} />
              Mes documents
            </NavLink>
            <NavLink
              to="/teacher/chat"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <MessageSquare size={20} />
              Investigation
            </NavLink>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Etudiant</div>
            <NavLink
              to="/student/upload"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Upload size={20} />
              Importer mon rapport
            </NavLink>
            <NavLink
              to="/student/training"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <GraduationCap size={20} />
              Mes rapports
            </NavLink>
            <NavLink
              to="/student/help"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <HelpCircle size={20} />
              Aide
            </NavLink>
          </div>
        </nav>

        <div style={{ marginTop: 'auto', fontSize: '0.75rem', color: 'var(--text-light)' }}>
          DocQuest v0.1.0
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
