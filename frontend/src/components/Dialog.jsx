import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

export default function Dialog({
  title,
  action,
  save,
  close,
  children,
  danger = false,
}) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await save(Object.fromEntries(new FormData(e.currentTarget)));
      close();
    } catch {
      setError("Couldn’t complete this action. Please try again.");
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="row">
          <h2 id="dialog-title">{title}</h2>
          <button
            className="icon"
            type="button"
            onClick={close}
            disabled={busy}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        {children}
        {error && <div role="alert">{error}</div>}
        {action && (
          <footer>
            <button type="button" disabled={busy} onClick={close}>
              Cancel
            </button>
            <button className={danger ? "danger" : "primary"} disabled={busy}>
              {busy ? "Working…" : action}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
