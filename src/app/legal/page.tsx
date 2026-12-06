'use client';
import { useStage } from '@/contexts/StageContext';

export default function LegalPage() {
  const { isStage } = useStage();

  if (isStage) {
    return (
      <>
        <h1 className="wv-titulo">Información legal</h1>
        <div className="wv-panel">
          <p>Próximamente.</p>
        </div>
      </>
    );
  }

  return (
    <div className="flex-1 px-6 py-10 max-w-3xl mx-auto w-full">
      <h1 className="text-2xl font-bold text-white mb-2">Información Legal</h1>
      <p className="text-sm" style={{ color: 'var(--muted)' }}>
        Próximamente.
      </p>
    </div>
  );
}
