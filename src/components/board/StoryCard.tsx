import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Profile, UserStory } from '../../types';
import { nextStatus, previousStatus } from '../../domain/status';
import { STATUS_LABELS } from '../../types';
import { Avatar } from '../Avatar';

interface StoryCardProps {
  story: UserStory;
  assignee: Profile | null;
  onMove: (story: UserStory, direction: 'prev' | 'next') => void;
  onOpen: (story: UserStory) => void;
}

/** A draggable user-story card with keyboard-accessible column controls. */
export function StoryCard({ story, assignee, onMove, onOpen }: StoryCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: story.id });

  const prev = previousStatus(story.status);
  const next = nextStatus(story.status);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <li ref={setNodeRef} style={style} className="story-card" data-testid="story-card">
      <div className="story-card-drag">
        <span
          className="drag-handle"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${story.title}`}
          role="button"
          tabIndex={-1}
        >
          ⠿
        </span>
        <button
          type="button"
          className="story-title-btn"
          onClick={() => onOpen(story)}
        >
          {story.title}
        </button>
      </div>
      <div className="story-card-meta">
        {story.points != null && (
          <span className="points-badge" title="Story points">
            {story.points}
          </span>
        )}
        <div className="spacer" />
        {assignee && <Avatar profile={assignee} />}
      </div>
      <div className="story-card-actions">
        <button
          type="button"
          className="icon-btn"
          disabled={!prev}
          aria-label={`Move "${story.title}" to ${prev ? STATUS_LABELS[prev] : ''}`}
          onClick={() => onMove(story, 'prev')}
        >
          ◀
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={!next}
          aria-label={`Move "${story.title}" to ${next ? STATUS_LABELS[next] : ''}`}
          onClick={() => onMove(story, 'next')}
        >
          ▶
        </button>
      </div>
    </li>
  );
}
