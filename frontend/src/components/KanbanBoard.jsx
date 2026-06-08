import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { Search, Filter, LayoutGrid } from "lucide-react";

import api from "../api";
import Column from "./Column";
import DashboardStats from "./DashboardStats";
import TaskModal from "./TaskModal";
import CreateTaskModal from "./CreateTaskModal";
import TaskDetailsModal from "./TaskDetailsModal";
import CreateBoardModal from "./CreateBoardModal";
import CreateColumnModal from "./CreateColumnModal";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] },
  },
};

export default function KanbanBoard() {
  const [boards, setBoards] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState(null);

  const [columns, setColumns] = useState([]);
  const [tasksByColumn, setTasksByColumn] = useState({});

  const [searchTerm, setSearchTerm] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [editingTask, setEditingTask] = useState(null);
  const [viewTask, setViewTask] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createColumnId, setCreateColumnId] = useState(null);
  const [createPrefTitle, setCreatePrefTitle] = useState("");
  const [createBoardModalOpen, setCreateBoardModalOpen] = useState(false);
  const [createColumnModalOpen, setCreateColumnModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    loadBoards();
  }, []);

  useEffect(() => {
    if (selectedBoardId) {
      loadBoard(selectedBoardId);
    }
  }, [selectedBoardId]);

  async function loadBoards(newBoardId = null) {
    const res = await api.get("/boards");

    setBoards(res.data);

    if (newBoardId) {
      setSelectedBoardId(newBoardId);
    } else if (res.data.length > 0 && !selectedBoardId) {
      setSelectedBoardId(res.data[0].id);
    }
  }

  async function loadBoard(boardId) {
    const columnRes = await api.get(`/boards/${boardId}/columns`);

    setColumns(columnRes.data);

    const map = {};

    for (const column of columnRes.data) {
      const taskRes = await api.get(`/columns/${column.id}/tasks`);

      map[column.id] = taskRes.data;
    }

    setTasksByColumn(map);
  }

  const findColumnOfTask = (taskId) => {
    return Object.keys(tasksByColumn).find((colId) =>
      tasksByColumn[colId]?.some((task) => task.id === taskId)
    );
  };

  const handleDragStart = ({ active }) => {
    const colId = findColumnOfTask(active.id);
    if (colId) {
      const task = tasksByColumn[colId].find(t => t.id === active.id);
      setActiveTask(task);
    }
  };

  const handleDragOver = ({ active, over }) => {
    if (!over) return;
    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const activeColId = findColumnOfTask(activeId);
    const overColId = findColumnOfTask(overId) || overId; 

    if (!activeColId || !overColId || activeColId === overColId) {
      return;
    }

    setTasksByColumn(prev => {
      const activeItems = prev[activeColId] || [];
      const overItems = prev[overColId] || [];
      const activeIndex = activeItems.findIndex(t => t.id === activeId);
      const overIndex = overItems.findIndex(t => t.id === overId);

      let newIndex;
      if (overId === overColId) {
        newIndex = overItems.length;
      } else {
        newIndex = overIndex >= 0 ? overIndex : overItems.length;
      }

      return {
        ...prev,
        [activeColId]: activeItems.filter(item => item.id !== activeId),
        [overColId]: [
          ...overItems.slice(0, newIndex),
          activeItems[activeIndex],
          ...overItems.slice(newIndex)
        ]
      };
    });
  };

  const handleDragEnd = async ({ active, over }) => {
    setActiveTask(null);
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    const activeColId = findColumnOfTask(activeId);
    const overColId = findColumnOfTask(overId) || overId;

    if (!activeColId || !overColId) return;

    let finalArray = tasksByColumn[activeColId];
    let finalIndex = finalArray.findIndex(t => t.id === activeId);

    if (activeColId === overColId) {
      const overIndex = finalArray.findIndex(t => t.id === overId);
      if (finalIndex !== overIndex && overIndex !== -1) {
        finalArray = arrayMove(finalArray, finalIndex, overIndex);
        finalIndex = overIndex;
        setTasksByColumn(prev => ({
          ...prev,
          [activeColId]: finalArray
        }));
      }
    }

    try {
       await api.put(`/tasks/${activeId}/move`, {
         targetColumnId: activeColId,
         targetPosition: finalIndex + 1
       });
       
       await api.put(`/columns/${activeColId}/tasks/reorder`, finalArray.map(t => t.id));
       
       await loadBoard(selectedBoardId);
    } catch (err) {
       console.error("Error moving task:", err);
    }
  };

  

  const deleteTask = async (task) => {
    if (!task?.id) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      await loadBoard(selectedBoardId);
    } catch (err) {
      console.error("Error deleting task:", err);
    }
  };

  const deleteColumn = async (columnId) => {
    if (!columnId || !selectedBoardId) return;
    try {
      await api.delete(`/boards/${selectedBoardId}/columns/${columnId}`);
      await loadBoard(selectedBoardId);
    } catch (err) {
      console.error("Error deleting column:", err);
    }
  };

  const filteredTasks = useMemo(() => {
    const result = {};

    columns.forEach((column) => {
      const tasks = tasksByColumn[column.id] || [];

      result[column.id] = tasks.filter((task) => {
        const searchMatch =
          !searchTerm ||
          task.title
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          task.description
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase());

        const priorityMatch =
          priorityFilter === "All" ||
          task.priority === priorityFilter;

        return searchMatch && priorityMatch;
      });
    });

    return result;
  }, [
    columns,
    tasksByColumn,
    searchTerm,
    priorityFilter,
  ]);

  return (
    <div className="board-container">

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <DashboardStats
          columns={columns}
          tasksByColumn={tasksByColumn}
        />
      </motion.div>

      <motion.div
        className="toolbar"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--text-muted)" }}>
          <LayoutGrid size={16} />
        </div>

        <select
          id="board-selector"
          value={selectedBoardId || ""}
          onChange={(e) =>
            setSelectedBoardId(Number(e.target.value))
          }
        >
          {boards.length === 0 && (
            <option value="" disabled>
              No boards available
            </option>
          )}
          {boards.map((board) => (
            <option
              key={board.id}
              value={board.id}
            >
              {board.name}
            </option>
          ))}
        </select>

        <button 
          className="btn btn-primary" 
          onClick={() => setCreateBoardModalOpen(true)}
          style={{ height: "48px" }}
        >
          + New Board
        </button>

        <div className="search-box">
          <Search size={16} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
          <input
            id="search-tasks"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) =>
              setSearchTerm(e.target.value)
            }
          />
        </div>

        <select
          id="priority-filter"
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value)
          }
        >
          <option value="All">
            All Priorities
          </option>

          <option value="High">
            High
          </option>

          <option value="Medium">
            Medium
          </option>

          <option value="Low">
            Low
          </option>
        </select>
      </motion.div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <motion.div
          className="kanban-grid"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >

          {columns.map((column, index) => (
            <motion.div key={column.id} variants={itemVariants}>
              <Column
                column={column}
                tasks={filteredTasks[column.id] || []}
                onCreateTask={(colId, pref) => {
                  setCreateColumnId(colId);
                  setCreatePrefTitle(pref || "");
                  setCreateModalOpen(true);
                }}
                onEditTask={setEditingTask}
                onDeleteTask={deleteTask}
                onDeleteColumn={deleteColumn}
                onOpenTask={setViewTask}
              />
            </motion.div>
          ))}

          {selectedBoardId && (
            <motion.div variants={itemVariants}>
              <div 
                onClick={() => setCreateColumnModalOpen(true)}
                style={{ 
                  height: "80px", 
                  borderRadius: "var(--radius-lg)", 
                  border: "2px dashed var(--border-default)", 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  cursor: "pointer",
                  color: "var(--text-muted)",
                  fontWeight: 600,
                  transition: "all var(--transition-fast)"
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = "var(--border-focus)";
                  e.currentTarget.style.color = "var(--text-primary)";
                  e.currentTarget.style.background = "rgba(99, 102, 241, 0.05)";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = "var(--border-default)";
                  e.currentTarget.style.color = "var(--text-muted)";
                  e.currentTarget.style.background = "transparent";
                }}
              >
                + Add Column
              </div>
            </motion.div>
          )}

        </motion.div>

        <DragOverlay dropAnimation={{ sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0.4" } } }) }}>
          {activeTask ? (
            <TaskCard
              task={activeTask}
              onEdit={() => {}}
              onDelete={() => {}}
              onOpen={() => {}}
            />
          ) : null}
        </DragOverlay>

      </DndContext>

      {editingTask && (
        <TaskModal
          task={editingTask}
          onClose={() =>
            setEditingTask(null)
          }
          onSaved={() =>
            loadBoard(selectedBoardId)
          }
        />
      )}

      {createModalOpen && (
        <CreateTaskModal
          columnId={createColumnId}
          prefTitle={createPrefTitle}
          onClose={() => setCreateModalOpen(false)}
          onCreated={() => {
            setCreateModalOpen(false);
            loadBoard(selectedBoardId);
          }}
        />
      )}

      {viewTask && (
        <TaskDetailsModal
          task={viewTask}
          onClose={() =>
            setViewTask(null)
          }
        />
      )}

      {createBoardModalOpen && (
        <CreateBoardModal
          onClose={() => setCreateBoardModalOpen(false)}
          onCreated={(newBoard) => {
            setCreateBoardModalOpen(false);
            loadBoards(newBoard.id);
          }}
        />
      )}

      {createColumnModalOpen && (
        <CreateColumnModal
          boardId={selectedBoardId}
          position={columns.length + 1}
          onClose={() => setCreateColumnModalOpen(false)}
          onCreated={() => {
            setCreateColumnModalOpen(false);
            loadBoard(selectedBoardId);
          }}
        />
      )}

    </div>
  );
}