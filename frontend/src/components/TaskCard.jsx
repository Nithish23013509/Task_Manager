import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, CalendarDays, Pencil, Trash2 } from "lucide-react";

export default function TaskCard({ task, column, saving, open }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
    transition,
  } = useSortable({
    id: task.id,
    disabled: saving,
    data: { task, columnId: column.id },
  });
  const due = task.dueDate && new Date(task.dueDate + "T00:00:00");
  const priority = task.priority || "Medium";
  const action = (type) => () => open({ type, column, task });
  return (
    <article
      className="card"
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
      }}
    >
      <div className="row">
        <span className={"badge " + priority}>{priority}</span>
        <button
          className="icon grip"
          {...attributes}
          {...listeners}
          aria-label={"Move " + task.title}
        >
          <GripVertical />
        </button>
      </div>
      <button className="details" onClick={action("view")} disabled={saving}>
        <strong>{task.title}</strong>
        {task.description && <span>{task.description}</span>}
      </button>
      <div className="row">
        <span
          className={due && due < new Date().setHours(0, 0, 0, 0) ? "late" : ""}
        >
          <CalendarDays />
          {due
            ? due.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "No due date"}
        </span>
        <button
          className="icon"
          title="Edit task"
          aria-label="Edit task"
          disabled={saving}
          onClick={action("edit")}
        >
          <Pencil />
        </button>
        <button
          className="icon remove"
          title="Delete task"
          aria-label="Delete task"
          disabled={saving}
          onClick={action("delete")}
        >
          <Trash2 />
        </button>
      </div>
    </article>
  );
}
