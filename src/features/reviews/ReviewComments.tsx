import React, {useMemo, useState} from 'react';
import {CornerDownRight, Send} from 'lucide-react';
import type {ReviewComment} from '../../types';
import {formatRelativeDate} from '../../utils/timers';
import {useApp} from '../../context/AppContext';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';

interface ReviewCommentsProps {
  submissionId: string;
  creatorId: string;
}

export const ReviewComments: React.FC<ReviewCommentsProps> = ({submissionId, creatorId}) => {
  const {store, currentUser, addComment, navigate, tr} = useApp();
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  const comments = useMemo(
    () =>
      store.comments
        .filter((c) => c.submissionId === submissionId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [store.comments, submissionId]
  );

  const roots = useMemo(() => comments.filter((c) => !c.parentId), [comments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!body.trim()) return;
    try {
      await addComment(submissionId, body.trim(), replyToId);
      setBody('');
      setReplyToId(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const renderNode = (comment: ReviewComment, depth = 0) => {
    const author = store.profiles.find((p) => p.id === comment.authorId);
    const children = comments.filter((c) => c.parentId === comment.id);

    return (
      <div key={comment.id} className={depth > 0 ? 'pl-6 pt-2.5' : 'pt-2.5'}>
        <div className="flex items-start gap-2.5">
          {author && <ModularAvatar config={author.avatarConfig} size={24} />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 text-xs">
              <button
                type="button"
                onClick={() => author && navigate(`/@${author.handle}`)}
                className="font-medium text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                @{author?.handle ?? tr('usuario', 'user')}
              </button>
              {comment.authorId === creatorId && (
                <span className="text-[11px] font-medium text-[var(--accent-brand)]">
                  {tr('Creador', 'Creator')}
                </span>
              )}
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-muted)]">{formatRelativeDate(comment.createdAt)}</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
              {comment.body}
            </p>
            {currentUser && depth < 2 && (
              <button
                type="button"
                onClick={() => setReplyToId(replyToId === comment.id ? null : comment.id)}
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <CornerDownRight className="w-3 h-3" />
                {tr('Responder', 'Reply')}
              </button>
            )}
          </div>
        </div>
        {children.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
      {roots.length > 0 && (
        <div className="divide-y divide-[var(--border-hairline)]/60 space-y-2.5">
          {roots.map((c) => renderNode(c, 0))}
        </div>
      )}

      {currentUser && (
        <form onSubmit={handleSubmit} className="space-y-1.5">
          {replyToId && (
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>{tr('Respondiendo al hilo seleccionado', 'Replying to selected thread')}</span>
              <button
                type="button"
                onClick={() => setReplyToId(null)}
                className="hover:text-[var(--text-primary)] cursor-pointer"
              >
                {tr('Cancelar respuesta', 'Cancel reply')}
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={400}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                replyToId
                  ? tr('Escribe tu respuesta...', 'Write your reply...')
                  : tr('Añade un comentario sobre esta reseña...', 'Add a comment on this review...')
              }
              className="flex-1 h-9 px-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
            />
            <button
              type="submit"
              disabled={body.trim().length < 2}
              aria-label={tr('Publicar comentario', 'Post comment')}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {tr('Enviar', 'Send')}
            </button>
          </div>
          {error && <p className="text-xs text-[var(--status-danger)]">{error}</p>}
        </form>
      )}
    </div>
  );
};
