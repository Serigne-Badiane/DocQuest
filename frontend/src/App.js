import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import UploadPage from './pages/UploadPage';
import DocumentsPage from './pages/DocumentsPage';
import DocumentViewPage from './pages/DocumentViewPage';
import ChatPage from './pages/ChatPage';
import StudentUploadPage from './pages/StudentUploadPage';
import StudentTrainingPage from './pages/StudentTrainingPage';
import HelpPage from './pages/HelpPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Redirection par défaut */}
          <Route index element={<Navigate to="/teacher/upload" replace />} />

          {/* Routes Professeur */}
          <Route path="teacher">
            <Route path="upload" element={<UploadPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="documents/:id" element={<DocumentViewPage />} />
            <Route path="chat" element={<ChatPage />} />
          </Route>

          {/* Routes Etudiant */}
          <Route path="student">
            <Route path="upload" element={<StudentUploadPage />} />
            <Route path="training" element={<StudentTrainingPage />} />
            <Route path="training/:docId" element={<StudentTrainingPage />} />
            <Route path="help" element={<HelpPage />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/teacher/upload" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
