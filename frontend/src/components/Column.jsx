import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Trash2, Plus } from "lucide-react";
import TaskCard from "./TaskCard";

export default function Column({ column, tasks, open, saving }) {
  const { setNodeRef, isOver } = useDroppable({
    id: "column-" + column.id,
    data: { columnId: column.id },
  });
  return (
    <section ref={setNodeRef} className={isOver ? "lane over" : "lane"}>
      <div className="row">
        <i />
        <h3>{column.name}</h3>
        <small>{tasks.length}</small>
        <button
          className="icon remove"
          disabled={saving}
          title="Delete column"
          aria-label={"Delete " + column.name}
          onClick={() => open({ type: "delete", column })}
        >
          <Trash2 />
        </button>
      </div>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        {tasks.map((task) => (
          <TaskCard key={task.id} {...{ task, column, saving, open }} />
        ))}
      </SortableContext>
      <button
        className="add"
        disabled={saving}
        onClick={() => open({ column, type: "new" })}
      >
        <Plus />
        Add task
      </button>
    </section>
  );
}
