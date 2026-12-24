import React, {useState} from 'react';
import {Check} from 'lucide-react';
import type {CommunityPost} from '../../types';
import {formatCountdownMs} from '../../utils/timers';
import {useApp} from '../../context/AppContext';
import {ChatBubble} from './ChatBubble';

interface PollCardProps {
  post: CommunityPost;
}

export const PollCard: React.FC<PollCardProps> = ({post}) => {
  const {store, currentUser, votePoll, tr} = useApp();
  const [error, setError] = useState<string | null>(null);

  const author = store.profiles.find((p) => p.id === post.authorId);
  const isMine = currentUser?.id === post.authorId;
  const options = post.options ?? [];
  const totalVotes = options.reduce((sum, o) => sum + o.voterIds.length, 0);
  const userVotedOptionId = currentUser
    ? (options.find((o) => o.voterIds.includes(currentUser.id))?.id ?? null)
    : null;
  const remainingMs = post.closesAt ? new Date(post.closesAt).getTime() - Date.now() : 0;
  const isClosed = remainingMs <= 0;
  const showResults = Boolean(userVotedOptionId) || isClosed;

  const handleVote = async (optionId: string) => {
    setError(null);
    try {
      await votePoll(post.id, optionId);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <ChatBubble
      author={author}
      isMine={isMine}
      kindLabel={tr('Encuesta', 'Poll')}
      createdAt={post.createdAt}
      metaRight={isClosed ? tr('Cerrada', 'Closed') : formatCountdownMs(remainingMs)}
      fullWidth
    >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[12.5px] font-semibold text-[var(--text-primary)] leading-snug break-words">
            {post.question}
          </h3>
          <span className="shrink-0 text-[10.5px] font-mono tabular-nums text-[var(--text-muted)] pt-0.5">
            {totalVotes} {totalVotes === 1 ? tr('voto', 'vote') : tr('votos', 'votes')}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          {options.map((opt) => {
            const pct = totalVotes > 0 ? Math.round((opt.voterIds.length / totalVotes) * 100) : 0;
            const isSelected = userVotedOptionId === opt.id;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={showResults}
                onClick={() => handleVote(opt.id)}
                className={`relative w-full text-left rounded-lg px-2.5 py-1.5 overflow-hidden transition-all ${
                  isSelected
                    ? 'bg-[var(--bg-surface)]/85 ring-1 ring-inset ring-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-surface)]/65 hover:bg-[var(--bg-surface)]'
                } ${showResults ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'}`}
              >
                {showResults && (
                  <span
                    className={`absolute inset-y-0 left-0 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isSelected ? 'bg-[var(--accent-primary)]/18' : 'bg-[var(--text-muted)]/10'
                    }`}
                    style={{width: `${pct}%`}}
                    aria-hidden="true"
                  />
                )}
                <div className="relative flex items-start justify-between gap-2 text-[11.5px] leading-snug">
                  <span
                    className={`inline-flex items-start gap-1.5 min-w-0 break-words ${
                      isSelected
                        ? 'font-semibold text-[var(--accent-primary)]'
                        : 'font-medium text-[var(--text-primary)]'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 shrink-0 mt-0.5" />}
                    <span className="break-words">{opt.label}</span>
                  </span>
                  {showResults && (
                    <span className="font-mono tabular-nums text-[10.5px] text-[var(--text-secondary)] shrink-0">
                      {pct}%
                      <span className="text-[var(--text-muted)] ml-1">({opt.voterIds.length})</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {error && <p className="text-[11px] text-[var(--status-danger)]">{error}</p>}
      </div>
    </ChatBubble>
  );
};
