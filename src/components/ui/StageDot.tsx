import React from 'react';
import type {AppStage} from '../../types';
import {useApp} from '../../context/AppContext';
import {translateStage} from '../../i18n';

interface StageDotProps {
  stage: AppStage;
  className?: string;
}

const STAGE_COLOR: Record<AppStage, string> = {
  'Idea/Prototipo': 'var(--stage-proto)',
  Beta: 'var(--stage-beta)',
  Lanzada: 'var(--stage-live)',
};

/** Indicador semántico minimalista con punto de color (sin pills infladas). */
export const StageDot: React.FC<StageDotProps> = ({stage, className = ''}) => {
  const {lang} = useApp();
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] whitespace-nowrap ${className}`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{backgroundColor: STAGE_COLOR[stage]}}
        aria-hidden="true"
      />
      {translateStage(stage, lang)}
    </span>
  );
};
