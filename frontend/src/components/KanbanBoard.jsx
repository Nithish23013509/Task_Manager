import { useEffect, useState } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragOverlay,
  pointerWithin,
  closestCenter,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Search, Columns3, ChartPie, Plus, ListFilter } from "lucide-react";
import Column from "./Column";
import DashboardStats from "./DashboardStats";
import TaskModal from "./TaskModal";
import api from "../api";

function collisions(args) {
  if (!args.pointerCoordinates) return closestCenter(args);
  const hits = pointerWithin(args);
  const cards = hits.filter(
    (hit) => hit.data.droppableContainer.data.current?.sortable,
  );
  return cards.length ? cards : hits;
}

export default function KanbanBoard({ boardId }) {
  const [data, setData] = useState(null);
  const [revision, reload] = useState(0);
  const [error, setError] = useState("");
  const [modal, open] = useState(null);
  const [active, drag] = useState(null);
  const [saving, busy] = useState(false);
  const [overview, showStats] = useState(false);
  const [search, query] = useState("");
  const [priority, filter] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function refresh() {
    setError("");
    busy(true);
    reload((n) => n + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const { data: columns } = await api.get(
          "/boards/" + boardId + "/columns",
          { signal },
        );
        columns.sort((a, b) => a.position - b.position);
        const entries = await Promise.all(
          columns.map(async (c) => [
            c.id,
            (await api.get("/columns/" + c.id + "/tasks", { signal })).data,
          ]),
        );
        if (!signal.aborted)
          setData({ columns, tasks: Object.fromEntries(entries) });
      } catch {
        if (!signal.aborted) setError("Couldn’t load the board.");
      } finally {
        if (!signal.aborted) busy(false);
      }
    }
    load();
    return () => controller.abort();
  }, [boardId, revision]);
  if (error)
    return (
      <div role="alert">
        {error}
        <button onClick={refresh}>Reload board</button>
      </div>
    );
  if (!data) return <p role="status">Loading tasks…</p>;
  const { tasks, columns } = data;
  async function move(task, from, to, overId) {
    if (saving || !tasks[to] || task.id === overId) return;
    const target = tasks[to].filter((t) => t.id !== task.id);
    const index = tasks[to].findIndex((t) => t.id === overId);
    const position = index < 0 ? target.length : index;
    if (from === to && tasks[from][position]?.id === task.id) return;
    target.splice(position, 0, task);
    const source = tasks[from].filter((t) => t.id !== task.id);
    setData({ columns, tasks: { ...tasks, [from]: source, [to]: target } });
    busy(true);
    const reorder = (id, list) =>
      api.put(
        "/columns/" + id + "/tasks/reorder",
        list.map((t) => t.id),
      );
    try {
      await api.put("/tasks/" + task.id + "/move", {
        targetColumnId: to,
        targetPosition: position + 1,
      });
      await reorder(to, target);
      if (from !== to && source.length) await reorder(from, source);
      refresh();
    } catch {
      setError("Couldn’t save the task order. Reload to check its position.");
      busy(false);
    }
  }
  function drop({ over }) {
    drag(null);
    if (!over || !active) return;
    const destination = over.data.current?.columnId;
    move(active.task, active.columnId, destination, over.id);
  }
  const add = (
    <button
      className="primary"
      disabled={saving}
      onClick={() => open({ type: "column" })}
    >
      <Plus />
      Add column
    </button>
  );
  const matches = (t) =>
    (!priority || (t.priority || "Medium") === priority) &&
    [t.title, t.description].some((s) =>
      s?.toLowerCase().includes(search.trim().toLowerCase()),
    );
  return (
    <>
      {columns.length === 0 ? (
        <section className="empty">
          <Columns3 />
          <h2>Add your first column</h2>
          <p>Start with a stage like “To do” to collect tasks.</p>
          {add}
        </section>
      ) : (
        <>
          <div className="toolbar">
            <nav>
              <button aria-pressed={!overview} onClick={() => showStats(false)}>
                <Columns3 />
                Board
              </button>
              <button aria-pressed={overview} onClick={() => showStats(true)}>
                <ChartPie />
                Overview
              </button>
            </nav>
            {!overview && (
              <>
                <div className="field">
                  <Search />
                  <input
                    type="search"
                    id="search-tasks"
                    placeholder="Search tasks"
                    aria-label="Search tasks"
                    value={search}
                    onChange={(e) => query(e.target.value)}
                  />
                </div>
                <div className="field">
                  <ListFilter />
                  <select
                    aria-label="Priority"
                    id="priority-filter"
                    value={priority}
                    onChange={(e) => filter(e.target.value)}
                  >
                    <option value="">All priorities</option>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>
                {add}
              </>
            )}
          </div>
          {overview ? (
            <DashboardStats columns={columns} tasks={tasks} />
          ) : (
            <>
              {(priority || search) && (
                <button
                  className="clear"
                  onClick={() => {
                    query("");
                    filter("");
                  }}
                >
                  {Object.values(tasks).flat().filter(matches).length} matching
                  · Clear filters
                </button>
              )}
              <DndContext
                sensors={sensors}
                collisionDetection={collisions}
                onDragStart={(e) => drag(e.active.data.current)}
                onDragCancel={() => drag(null)}
                onDragEnd={drop}
              >
                <div className="lanes" aria-busy={saving}>
                  {columns.map((c) => (
                    <Column
                      key={c.id}
                      column={c}
                      tasks={tasks[c.id].filter(matches)}
                      open={open}
                      saving={saving}
                    />
                  ))}
                </div>
                <DragOverlay>
                  {active && (
                    <div className="card floating">{active.task.title}</div>
                  )}
                </DragOverlay>
              </DndContext>
            </>
          )}
        </>
      )}
      {modal && (
        <TaskModal
          key={modal.type}
          {...{ modal, open, columns, tasks, boardId, refresh, move }}
        />
      )}
    </>
  );
}
