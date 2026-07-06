import { useMemo, useRef, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Profile, StoryStatus, UserStory } from '../../types';
import { BOARD_COLUMNS, STATUS_LABELS } from '../../types';
import { buildBoard, moveStory, type Board as BoardModel } from '../../domain/board';
import { nextStatus, previousStatus } from '../../domain/status';
import { totalPoints } from '../../domain/points';
import { StoryCard } from './StoryCard';

interface BoardProps {
  stories: UserStory[];
  members: Profile[];
  /** Persist the stories whose position/status changed after a move. */
  onPersist: (changed: UserStory[]) => Promise<void> | void;
  onOpenStory: (story: UserStory) => void;
}

/** The Scrum/Kanban board: one column per visible status. */
export function Board({ stories, members, onPersist, onOpenStory }: BoardProps) {
  const [board, setBoard] = useState<BoardModel>(() => buildBoard(stories));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  // Reset local board state whenever the source stories genuinely differ from
  // what we're already showing (e.g. a story was added, or a move persisted).
  const signature = signatureOfStories(stories);
  const lastSignature = useRef(signature);
  if (signature !== lastSignature.current && signature !== signatureOf(board)) {
    lastSignature.current = signature;
    setBoard(buildBoard(stories));
  }

  const membersById = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );

  function apply(storyId: string, toStatus: StoryStatus, toIndex: number) {
    const result = moveStory(board, storyId, toStatus, toIndex);
    if (result.changed.length === 0) return;
    setBoard(result.board);
    void onPersist(result.changed);
  }

  function handleButtonMove(story: UserStory, direction: 'prev' | 'next') {
    const target =
      direction === 'next' ? nextStatus(story.status) : previousStatus(story.status);
    if (!target) return;
    apply(story.id, target, board[target].length);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    // The drop target is either a column container or another card.
    const overColumn = BOARD_COLUMNS.find((c) => c === overId);
    if (overColumn) {
      apply(activeId, overColumn, board[overColumn].length);
      return;
    }
    const targetStatus = BOARD_COLUMNS.find((c) =>
      board[c].some((s) => s.id === overId),
    );
    if (!targetStatus) return;
    const index = board[targetStatus].findIndex((s) => s.id === overId);
    apply(activeId, targetStatus, index);
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="board" data-testid="board">
        {BOARD_COLUMNS.map((status) => {
          const column = board[status];
          return (
            <section key={status} className="board-column" data-status={status}>
              <header className="column-header">
                <h3>{STATUS_LABELS[status]}</h3>
                <span className="column-count">{column.length}</span>
                <span className="column-points">{totalPoints(column)} pts</span>
              </header>
              <SortableContext
                items={column.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <ul className="column-list" data-testid={`column-${status}`}>
                  {column.map((story) => (
                    <StoryCard
                      key={story.id}
                      story={story}
                      assignee={
                        story.assignee_id
                          ? membersById.get(story.assignee_id) ?? null
                          : null
                      }
                      onMove={handleButtonMove}
                      onOpen={onOpenStory}
                    />
                  ))}
                  {column.length === 0 && (
                    <li className="column-empty">No stories</li>
                  )}
                </ul>
              </SortableContext>
            </section>
          );
        })}
      </div>
    </DndContext>
  );
}

function signatureOfStories(stories: UserStory[]): string {
  return [...stories]
    .filter((s) => (BOARD_COLUMNS as StoryStatus[]).includes(s.status))
    .sort((a, b) =>
      a.status === b.status
        ? a.position - b.position
        : BOARD_COLUMNS.indexOf(a.status) - BOARD_COLUMNS.indexOf(b.status),
    )
    .map((s) => `${s.id}:${s.status}:${s.position}`)
    .join('|');
}

function signatureOf(board: BoardModel): string {
  return BOARD_COLUMNS.flatMap((c) =>
    board[c].map((s) => `${s.id}:${s.status}:${s.position}`),
  ).join('|');
}
