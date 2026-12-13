import { Pencil, Trash2 } from "lucide-react";
import Dialog from "./Dialog";
import api from "../api";

export default function TaskModal({
  modal,
  open,
  columns,
  tasks,
  boardId,
  refresh,
  move,
}) {
  const { type, task, column } = modal;
  const close = () => open(null);
  const id = column?.id;
  const base = "/boards/" + boardId + "/columns";
  if (type === "view")
    return (
      <Dialog title={task.title} close={close}>
        <p className="description">{task.description || "No description"}</p>
        <div className="row">
          <strong>{task.priority || "Medium"} priority</strong>
          {task.dueDate ? "Due " + task.dueDate : "No due date"}
        </div>
        <label>
          Move to column
          <select
            value={id}
            onChange={(e) => {
              move(task, id, e.target.value);
              close();
            }}
          >
            {columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <footer>
          <button
            type="button"
            className="remove"
            onClick={() => open({ ...modal, type: "delete" })}
          >
            <Trash2 />
            Delete
          </button>
          <button
            className="primary"
            type="button"
            onClick={() => open({ ...modal, type: "edit" })}
          >
            <Pencil />
            Edit task
          </button>
        </footer>
      </Dialog>
    );
  if (type === "delete")
    return (
      <Dialog
        danger
        title={task ? "Delete task?" : "Delete column?"}
        action="Delete"
        close={close}
        save={async () => {
          await api.delete(task ? "/tasks/" + task.id : base + "/" + id);
          refresh();
        }}
      >
        <p>
          “{task ? task.title : column.name}” will be permanently deleted.
          {!task && tasks[id].length > 0
            ? " This column contains " + tasks[id].length + " task(s)."
            : ""}
        </p>
      </Dialog>
    );
  if (type === "column")
    return (
      <Dialog
        title="New column"
        action="Add column"
        close={close}
        save={async ({ name }) => {
          await api.post(base, {
            name: name.trim(),
            position: Math.max(0, ...columns.map((c) => c.position || 0)) + 1,
          });
          refresh();
        }}
      >
        <label>
          Column name
          <input
            required
            pattern=".*\S.*"
            name="name"
            placeholder="e.g. In review"
          />
        </label>
      </Dialog>
    );
  return (
    <Dialog
      title={task ? "Edit task" : "New task"}
      action={task ? "Save changes" : "Create task"}
      close={close}
      save={async ({ title, description, priority, dueDate }) => {
        const body = {
          title: title.trim(),
          description,
          priority,
          dueDate: dueDate || null,
          position:
            task?.position ??
            Math.max(0, ...tasks[id].map((t) => t.position || 0)) + 1,
        };
        if (task) await api.put("/tasks/" + task.id, body);
        else await api.post("/columns/" + id + "/tasks", body);
        refresh();
      }}
    >
      <label>
        Task title
        <input
          name="title"
          defaultValue={task?.title}
          required
          pattern=".*\S.*"
          placeholder="What needs to be done?"
        />
      </label>
      <label>
        Description
        <textarea
          name="description"
          rows="4"
          defaultValue={task?.description}
          placeholder="Add details…"
        />
      </label>
      <div className="pair">
        <label>
          Priority
          <select name="priority" defaultValue={task?.priority || "Medium"}>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </label>
        <label>
          Due date
          <input type="date" name="dueDate" defaultValue={task?.dueDate} />
        </label>
      </div>
    </Dialog>
  );
}
