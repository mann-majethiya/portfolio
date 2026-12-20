'use client';

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';

export interface SortableItem {
  id: string;
}

function SortableRow<T extends SortableItem>({
  item,
  index,
  children,
}: {
  item: T;
  index: number;
  children: (ctx: {
    item: T;
    index: number;
    handleProps: Record<string, unknown>;
    isDragging: boolean;
  }) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <li ref={setNodeRef} style={style} className={isDragging ? 'relative opacity-90' : ''}>
      {children({
        item,
        index,
        handleProps: { ...attributes, ...listeners },
        isDragging,
      })}
    </li>
  );
}

/**
 * Reusable keyboard-accessible drag-and-drop list powered by `@dnd-kit`.
 * Shared across Settings (socials, nav), Pages (sections), Disciplines, Projects, and Skills.
 */
export function SortableList<T extends SortableItem>({
  items,
  onReorder,
  children,
  className = 'space-y-2',
}: {
  items: T[];
  onReorder: (nextItems: T[]) => void;
  children: (ctx: {
    item: T;
    index: number;
    handleProps: Record<string, unknown>;
    isDragging: boolean;
  }) => ReactNode;
  className?: string;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    onReorder(arrayMove(items, oldIndex, newIndex));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((item, index) => (
            <SortableRow key={item.id} item={item} index={index}>
              {children}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

export function DragHandleButton(props: Record<string, unknown>) {
  return (
    <button
      type="button"
      aria-label="Drag to reorder"
      title="Drag to reorder (Space + Arrow keys)"
      className="flex size-8 shrink-0 cursor-grab items-center justify-center rounded border border-neutral-200 bg-neutral-50 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none active:cursor-grabbing"
      {...props}
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="3.5" r="1.25" />
        <circle cx="11" cy="3.5" r="1.25" />
        <circle cx="5" cy="8" r="1.25" />
        <circle cx="11" cy="8" r="1.25" />
        <circle cx="5" cy="12.5" r="1.25" />
        <circle cx="11" cy="12.5" r="1.25" />
      </svg>
    </button>
  );
}
