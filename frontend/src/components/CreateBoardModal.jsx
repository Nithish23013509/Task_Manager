import { useState } from "react";
import { motion } from "framer-motion";
import { X, Sparkles } from "lucide-react";
import api from "../api";

export default function CreateBoardModal({
  onClose,
  onCreated,
}) {
  const [name, setName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const createBoard = async () => {
    if (!name.trim()) return;

    setIsCreating(true);

    try {
      const res = await api.post("/boards", {
        name,
      });

      onCreated(res.data);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="task-create-modal"
        initial={{ opacity: 0, scale: 0.88, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2>Create New Board</h2>
          <motion.button
            className="icon-close"
            onClick={onClose}
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
          >
            <X size={18} />
          </motion.button>
        </div>

        <input
          id="create-board-name"
          placeholder="Board Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />

        <div className="modal-actions" style={{ marginTop: "24px" }}>
          <motion.button
            className="cancel-btn"
            onClick={onClose}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            Cancel
          </motion.button>

          <motion.button
            className="create-btn"
            onClick={createBoard}
            disabled={isCreating}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            style={{
              opacity: isCreating ? 0.7 : 1,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Sparkles size={15} />
            {isCreating ? "Creating..." : "Create Board"}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
