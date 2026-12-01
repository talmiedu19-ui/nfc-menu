"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useState, useTransition } from "react";

interface Row {
  id: string;
}

function SortableRow({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      className={`sort-row${isDragging ? " is-dragging" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="drag-handle"
        aria-label="גרירה לשינוי סדר (אפשר גם עם מקשי החצים)"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <div className="sort-row-body">{children}</div>
    </li>
  );
}

/**
 * רשימה שנגררת לשינוי סדר (עכבר, מגע ומקלדת). השינוי מוצג מיד, נשמר בשרת,
 * ובכשל חוזר לסדר הקודם עם הודעה.
 */
export function SortableList<T extends Row>({
  rows,
  renderRow,
  onReorder,
}: {
  rows: T[];
  renderRow: (row: T) => React.ReactNode;
  onReorder: (ids: string[]) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [local, setLocal] = useState(rows);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  // סנכרון כשהשרת מחזיר נתונים חדשים (הוספה, מחיקה)
  useEffect(() => setLocal(rows), [rows]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = local.findIndex((r) => r.id === active.id);
    const to = local.findIndex((r) => r.id === over.id);
    if (from < 0 || to < 0) return;

    const previous = local;
    const next = arrayMove(local, from, to);
    setLocal(next);
    setError(null);
    start(async () => {
      const res = await onReorder(next.map((r) => r.id));
      if (!res.ok) {
        setLocal(previous);
        setError(res.error ?? "שמירת הסדר נכשלה");
      }
    });
  }

  return (
    <>
      {error && (
        <p className="form-msg form-msg-error" role="alert">
          {error}
        </p>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={local.map((r) => r.id)} strategy={verticalListSortingStrategy}>
          <ul className="sort-list">
            {local.map((row) => (
              <SortableRow key={row.id} id={row.id}>
                {renderRow(row)}
              </SortableRow>
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </>
  );
}
