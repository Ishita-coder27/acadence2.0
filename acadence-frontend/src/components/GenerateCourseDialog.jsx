import React, { useState } from "react";
import { createPortal } from "react-dom";
import { FaTimes, FaRobot, FaSpinner, FaFileUpload } from "react-icons/fa";
import { ACCEPT, readNoteFile } from "../lib/noteFile";

const MIN_NOTES = 80;
const MAX_NOTES = 100_000;

export default function GenerateCourseDialog({ isOpen, onClose, onGenerate, isGenerating, suggestion, fromNotes }) {
  const [source, setSource] = useState(fromNotes ? "notes" : "topic");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState(null); // { name, file, type } for a PDF or photo
  const [formData, setFormData] = useState({
    topic: suggestion?.title || "",
    difficulty: ["intermediate", "advanced"].includes(suggestion?.difficulty) ? suggestion.difficulty : "beginner",
    numberOfLessons: 3,
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const newErrors = {};
    if (source === "notes") {
      if (!file && notes.trim().length < MIN_NOTES) newErrors.notes = "Paste a few more lines, or choose a file";
    } else if (!formData.topic.trim()) {
      newErrors.topic = "Course topic is required";
    } else if (formData.topic.trim().length < 3) {
      newErrors.topic = "Topic must be at least 3 characters";
    }

    const lessons = parseInt(formData.numberOfLessons);
    if (lessons < 3 || lessons > 10) {
      newErrors.numberOfLessons = "Number of lessons must be between 3 and 10";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (source === "topic") onGenerate(formData);
    else onGenerate({ ...formData, notes: file || { file: notes.trim(), type: "text/plain" } });
  };

  const chooseFile = async (chosen) => {
    if (!chosen) return;
    setErrors({});
    try {
      const ready = await readNoteFile(chosen);
      if (ready.text !== undefined) {
        setFile(null);
        setNotes(ready.text.slice(0, MAX_NOTES));
      } else setFile({ name: chosen.name, ...ready });
    } catch (error) {
      setErrors({ notes: error.message });
    }
  };

  if (!isOpen) return null;

  // Placed on the page itself, because it can open while the page is still sliding in
  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center z-50 p-4"
      style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', backgroundColor: 'transparent' }}
    >
      <div
        className="rounded-2xl shadow-2xl max-w-md w-full max-h-full overflow-y-auto p-6 relative animate-scale-in border"
        style={{
          backgroundColor: "var(--color-bg-elevated)",
          borderColor: "var(--color-border-light)",
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 transition hover:scale-110"
          style={{ color: "var(--color-text-tertiary)" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-text-primary)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--color-text-tertiary)")}
        >
          <FaTimes size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <FaRobot className="text-3xl" style={{ color: "var(--s-accent-ink)" }} />
          <div>
            <h2 className="text-2xl font-bold" style={{ color: "var(--color-text-primary)" }}>
              Make a course
            </h2>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              Lessons and a quiz, made for you
            </p>
          </div>
        </div>

        {isGenerating && (
          <div className="making" role="status">
            <suite-loader aria-hidden="true" />
            <p>{source === "notes" ? "Reading your notes and writing lessons" : "Writing lessons and a quiz"}. This can take half a minute.</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4" hidden={isGenerating}>
          <div className="pick-pills" role="group" aria-label="Make the course from">
            {[["topic", "From a topic"], ["notes", "From my notes"]].map(([id, label]) => (
              <label key={id}>
                <input type="radio" name="source" checked={source === id} disabled={isGenerating} onChange={() => { setSource(id); setErrors({}); }} />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {source === "notes" ? (
            <div className="notes-input">
              {file ? (
                <p className="notes-file"><strong>{file.name}</strong><button type="button" disabled={isGenerating} onClick={() => setFile(null)}>Remove</button></p>
              ) : (
                <>
                  <label>
                    Paste your notes
                    <textarea className="field" rows={5} value={notes} maxLength={MAX_NOTES} disabled={isGenerating} onChange={(e) => { setNotes(e.target.value); setErrors({}); }} />
                  </label>
                  <label
                    className="notes-drop"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); chooseFile(e.dataTransfer.files[0]); }}
                  >
                    <input type="file" className="sr-only" accept={ACCEPT} disabled={isGenerating} onChange={(e) => { chooseFile(e.target.files[0]); e.target.value = ""; }} />
                    <FaFileUpload aria-hidden="true" /> Or choose a PDF or a photo, handwriting is fine
                  </label>
                </>
              )}
              {errors.notes && <p className="study-error" role="alert">{errors.notes}</p>}
            </div>
          ) : (
          <div>
            <label
              className="block text-sm font-medium mb-2"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Course Topic *
            </label>
            <input
              type="text"
              name="topic"
              value={formData.topic}
              onChange={handleChange}
              placeholder="e.g., Web Development, Python Basics, Machine Learning"
              disabled={isGenerating}
              className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--color-bg-secondary)",
                borderColor: errors.topic ? "var(--color-error)" : "var(--color-border-light)",
                color: "var(--color-text-primary)",
              }}
            />
            {errors.topic && (
              <p className="text-sm mt-1" style={{ color: "var(--color-error)" }}>
                {errors.topic}
              </p>
            )}
          </div>
          )}

          {/* Difficulty Select */}
          <div>
            <label
              className="block text-sm font-medium mb-2"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Difficulty Level
            </label>
            <select
              name="difficulty"
              value={formData.difficulty}
              onChange={handleChange}
              disabled={isGenerating}
              className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--color-bg-secondary)",
                borderColor: "var(--color-border-light)",
                color: "var(--color-text-primary)",
              }}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          {/* Number of Lessons */}
          <div>
            <label
              className="block text-sm font-medium mb-2"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Number of Lessons (3–10)
            </label>
            <input
              type="number"
              name="numberOfLessons"
              value={formData.numberOfLessons}
              onChange={handleChange}
              min="3"
              max="10"
              disabled={isGenerating}
              className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--color-bg-secondary)",
                borderColor: errors.numberOfLessons
                  ? "var(--color-error)"
                  : "var(--color-border-light)",
                color: "var(--color-text-primary)",
              }}
            />
            {errors.numberOfLessons && (
              <p className="text-sm mt-1" style={{ color: "var(--color-error)" }}>
                {errors.numberOfLessons}
              </p>
            )}
          </div>

          {/* Buttons */}
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              className="flex-1 px-4 py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--color-bg-tertiary)",
                color: "var(--color-text-primary)",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="flex-1 px-4 py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-text-inverse)",
              }}
            >
              {isGenerating ? (
                <>
                  <FaSpinner className="animate-spin" />
                  {source === "notes" ? "Reading your notes..." : "Generating..."}
                </>
              ) : (
                <>
                  <FaRobot />
                  Generate
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>,
    document.body
  );
}
