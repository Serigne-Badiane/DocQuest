import React from 'react';
import { BookOpen, MessageSquare, FileText, GraduationCap } from 'lucide-react';

function HelpPage() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Aide</h1>
        <p className="page-subtitle">Guide d'utilisation de DocQuest</p>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius)',
                background: '#eff6ff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                flexShrink: 0,
              }}
            >
              <GraduationCap size={24} />
            </div>
            <div>
              <h3 style={{ marginBottom: '0.5rem' }}>Mode Entrainement</h3>
              <p style={{ color: 'var(--text-light)', lineHeight: 1.7 }}>
                Le mode entrainement vous permet de vous préparer à votre soutenance en répondant
                aux questions types générées à partir de votre rapport de stage.
              </p>
              <ul style={{ marginTop: '0.75rem', marginLeft: '1.25rem', color: 'var(--text-light)' }}>
                <li>Sélectionnez votre rapport dans la liste</li>
                <li>Parcourez les questions une par une</li>
                <li>Répondez à voix haute comme en soutenance</li>
                <li>Utilisez les indices si vous bloquez</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius)',
                background: '#f0fdf4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#22c55e',
                flexShrink: 0,
              }}
            >
              <MessageSquare size={24} />
            </div>
            <div>
              <h3 style={{ marginBottom: '0.5rem' }}>Conseils pour la soutenance</h3>
              <ul style={{ marginTop: '0.75rem', marginLeft: '1.25rem', color: 'var(--text-light)', lineHeight: 1.8 }}>
                <li>Préparez une introduction de 2-3 minutes présentant votre stage</li>
                <li>Relisez les parties clés de votre rapport la veille</li>
                <li>Entrainez-vous à répondre en 1-2 minutes par question</li>
                <li>Soyez honnête si vous ne connaissez pas la réponse</li>
                <li>Illustrez vos réponses avec des exemples concrets</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius)',
                background: '#fef3c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#f59e0b',
                flexShrink: 0,
              }}
            >
              <FileText size={24} />
            </div>
            <div>
              <h3 style={{ marginBottom: '0.5rem' }}>Types de questions</h3>
              <p style={{ color: 'var(--text-light)', marginBottom: '0.75rem' }}>
                Les questions générées couvrent différents aspects :
              </p>
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#22c55e',
                    }}
                  />
                  <span><strong>Compréhension</strong> : Vérifier que vous avez compris ce que vous avez écrit</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#f59e0b',
                    }}
                  />
                  <span><strong>Evaluation</strong> : Analyser votre travail et vos choix</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#ef4444',
                    }}
                  />
                  <span><strong>Vérification</strong> : Confirmer vos compétences techniques</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ background: 'var(--background)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <BookOpen size={20} color="var(--primary)" />
            <strong>A propos de DocQuest</strong>
          </div>
          <p style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>
            DocQuest est une application locale qui utilise l'intelligence artificielle pour
            aider les enseignants à évaluer les rapports de stage et les étudiants à se préparer
            à leur soutenance. Toutes les données restent sur le serveur de l'école, aucune
            information n'est envoyée à des services externes.
          </p>
        </div>
      </div>
    </div>
  );
}

export default HelpPage;
