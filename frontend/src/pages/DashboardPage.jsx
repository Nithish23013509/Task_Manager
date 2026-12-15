import { useState, useEffect } from "react";
import { ChevronDown, LogOut, Plus, PanelsTopLeft } from "lucide-react";
import { useAuth } from "../context/useAuth";
import Brand from "../components/Brand";
import ThemeToggle from "../components/ThemeToggle";
import KanbanBoard from "../components/KanbanBoard";
import Dialog from "../components/Dialog";
import api from "../api";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [boards, setBoards] = useState(null);
  const [selected, select] = useState("");
  const [creating, create] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (failed) return;
    const controller = new AbortController();
    api
      .get("/boards", { signal: controller.signal })
      .then(({ data }) => {
        setBoards(data);
        select(data[0]?.id);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [failed]);
  const board = boards?.find((b) => b.id === selected);
  const add = (
    <button className="secondary" onClick={() => create(true)}>
      <Plus />
      New board
    </button>
  );
  return (
    <>
      <header>
        <Brand />
        <div className="account">
          <ThemeToggle />
          <b title={user.email}>
            {(user.name || user.email).slice(0, 1).toUpperCase()}
          </b>
          <span>{user.email}</span>
          <button
            title="Sign out"
            aria-label="Sign out"
            className="icon"
            onClick={logout}
          >
            <LogOut />
          </button>
        </div>
      </header>
      <main className="workspace">
        {failed ? (
          <section className="empty" role="alert">
            Couldn’t load your boards.
            <button onClick={() => fail(false)}>Retry</button>
          </section>
        ) : !boards ? (
          <p role="status">Loading boards…</p>
        ) : !board ? (
          <section className="empty">
            <img src="/stride.svg" alt="" />
            <h1>Create your first board</h1>
            <p>Use a board to organize tasks for a project.</p>
            {add}
          </section>
        ) : (
          <>
            <div className="titlebar">
              <div className="picker">
                <PanelsTopLeft />
                <h1>{board.name}</h1>
                <ChevronDown />
                <select
                  id="board-selector"
                  aria-label="Switch board"
                  value={selected}
                  onChange={(e) => select(e.target.value)}
                >
                  {boards.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              {add}
            </div>
            <KanbanBoard key={selected} boardId={selected} />
          </>
        )}
      </main>
      {creating && (
        <Dialog
          title="New board"
          action="Create board"
          close={() => create(false)}
          save={async ({ name }) => {
            const { data } = await api.post("/boards", { name: name.trim() });
            setBoards([...boards, data]);
            select(data.id);
          }}
        >
          <label>
            Board name
            <input
              required
              pattern=".*\S.*"
              name="name"
              placeholder="e.g. Website redesign"
            />
          </label>
        </Dialog>
      )}
    </>
  );
}
