import React from 'react';
import type {Profile} from '../../types';
import {formatRelativeDate} from '../../utils/timers';
import {useApp} from '../../context/AppContext';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';

interface ChatBubbleProps {
  author: Profile | undefined;
  isMine: boolean;
  kindLabel: string;
  createdAt: string;
  metaRight?: string;
  fullWidth?: boolean;
  children: React.ReactNode;
}

/** Burbuja de chat compacta con ancho ajustado al contenido y sin espacio desperdiciado. */
export const ChatBubble: React.FC<ChatBubbleProps> = ({
  author,
  isMine,
  kindLabel,
  createdAt,
  metaRight,
  fullWidth = false,
  children,
}) => {
  const {navigate, tr} = useApp();

  return (
    <div className={`flex items-start gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
      {author && (
        <button
          type="button"
          onClick={() => navigate(`/@${author.handle}`)}
          aria-label={tr(`Ver perfil de @${author.handle}`, `View @${author.handle}'s profile`)}
          className="shrink-0 mt-4 cursor-pointer hover:opacity-90 transition-opacity"
        >
          <ModularAvatar config={author.avatarConfig} size={24} />
        </button>
      )}

      <div
        className={`flex flex-col min-w-0 max-w-[90%] sm:max-w-[78%] lg:max-w-[66%] ${
          fullWidth ? 'w-full' : 'w-full sm:w-fit sm:min-w-[300px]'
        } ${isMine ? 'items-end' : 'items-start'}`}
      >
        <div
          className={`flex flex-wrap items-center gap-x-1.5 gap-y-0 px-0.5 mb-0.5 text-[10.5px] leading-tight ${
            isMine ? 'justify-end' : 'justify-start'
          }`}
        >
          <button
            type="button"
            onClick={() => author && navigate(`/@${author.handle}`)}
            className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] hover:underline cursor-pointer"
          >
            <span>{isMine ? tr('Tú', 'You') : `@${author?.handle ?? tr('creador', 'creator')}`}</span>
            <PodiumMedal rank={author?.weeklyRankBadge} size={13} />
          </button>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="text-[var(--accent-primary)] font-medium">{kindLabel}</span>
          {metaRight && (
            <>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{metaRight}</span>
            </>
          )}
          <span className="text-[var(--text-muted)]">·</span>
          <span className="font-mono tabular-nums text-[var(--text-muted)]">
            {formatRelativeDate(createdAt)}
          </span>
        </div>

        <div
          className={`w-full rounded-xl px-3 py-2 border transition-colors break-words ${
            isMine
              ? 'rounded-tr-sm bg-[var(--accent-tint)] border-[var(--accent-primary)]/20'
              : 'rounded-tl-sm bg-[var(--bg-surface)] border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(9,9,11,0.03)]'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
