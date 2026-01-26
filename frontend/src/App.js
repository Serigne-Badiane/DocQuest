import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import StudentUploadPage from './pages/StudentUploadPage';
import DashboardPage from './pages/DashboardPage';
import SpellingPage from './pages/SpellingPage';
import StudentTrainingPage from './pages/StudentTrainingPage';
import SEBPage from './pages/SEBPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Redirection par défaut */}
          <Route index element={<Navigate to="/upload" replace />} />

          {/* Routes Étudiant */}
          <Route path="upload" element={<StudentUploadPage />} />
          <Route path="dashboard/:docId" element={<DashboardPage />} />
          <Route path="spelling/:docId" element={<SpellingPage />} />
          <Route path="training" element={<StudentTrainingPage />} />
          <Route path="training/:docId" element={<StudentTrainingPage />} />
          <Route path="seb/:docId" element={<SEBPage />} />

          {/* 404 */}
          <Route path="*" element={<Navigate to="/upload" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
