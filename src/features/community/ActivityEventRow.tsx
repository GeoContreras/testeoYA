import React from 'react';
import type {CommunityPost} from '../../types';
import {formatRelativeDate} from '../../utils/timers';
import {useApp} from '../../context/AppContext';

interface ActivityEventRowProps {
  post: CommunityPost;
}

/** Aviso de sistema ultraligero dentro del feed de comunidad. */
export const ActivityEventRow: React.FC<ActivityEventRowProps> = ({post}) => {
  const {navigate, tr} = useApp();

  return (
    <div className="flex justify-center py-0.5">
      <button
        type="button"
        onClick={() => post.eventLinkPath && navigate(post.eventLinkPath)}
        className="max-w-[94%] sm:max-w-[82%] inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/70 transition-colors cursor-pointer text-left sm:text-center leading-snug"
      >
        <span
          className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]/70 shrink-0"
          aria-hidden="true"
        />
        <span className="break-words">
          {post.eventText ?? tr('Actividad reciente en TesteoYA', 'Recent activity on TesteoYA')}
          <span className="mx-1.5 opacity-60">·</span>
          <span className="font-mono tabular-nums text-[10.5px] opacity-80 whitespace-nowrap">
            {formatRelativeDate(post.createdAt)}
          </span>
        </span>
      </button>
    </div>
  );
};
