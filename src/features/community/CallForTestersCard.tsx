import React from 'react';
import {ArrowUpRight} from 'lucide-react';
import type {CommunityPost} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {useApp} from '../../context/AppContext';
import {translateCategory} from '../../i18n';
import {AppLogo} from '../../components/common/AppLogo';
import {StageDot} from '../../components/ui/StageDot';
import {ChatBubble} from './ChatBubble';

interface CallForTestersCardProps {
  post: CommunityPost;
}

export const CallForTestersCard: React.FC<CallForTestersCardProps> = ({post}) => {
  const {store, currentUser, navigate, lang, tr} = useApp();
  const author = store.profiles.find((p) => p.id === post.authorId);
  const app = store.apps.find((a) => a.id === post.appId);
  if (!app) return null;

  const freeSlots = Math.max(0, app.slotsTotal - app.slotsReserved - app.slotsCompleted);
  const isMine = currentUser?.id === post.authorId;

  return (
    <ChatBubble
      author={author}
      isMine={isMine}
      kindLabel={tr('Visitas', 'Tester call')}
      createdAt={post.createdAt}
      metaRight={`+${app.rewardPerTest} cr · ${freeSlots} ${tr('libres', 'open')}`}
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div
            onClick={() => navigate(`/app/${app.slug}`)}
            className="flex items-center gap-2 min-w-0 cursor-pointer"
          >
            <AppLogo name={app.name} targetUrl={app.targetUrl} logoUrl={app.logoUrl} size={26} />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[12.5px] font-semibold text-[var(--text-primary)] hover:underline truncate">
                {app.name}
              </span>
              <StageDot stage={app.stage} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/app/${app.slug}`)}
            className="h-6.5 px-2.5 inline-flex items-center gap-1 text-[11px] font-semibold rounded-md bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-fg)] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{tr('Probar', 'Test')}</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <div className="pl-[34px] flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          {post.note && (
            <p className="text-[11.5px] text-[var(--text-secondary)] leading-snug break-words">
              {post.note}
            </p>
          )}
          <span className="text-[10.5px] text-[var(--text-muted)] whitespace-nowrap">
            {CATEGORY_EMOJI[app.category]} {translateCategory(app.category, lang)}
          </span>
        </div>
      </div>
    </ChatBubble>
  );
};
