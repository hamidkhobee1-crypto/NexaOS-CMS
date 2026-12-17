// Shared client-side UI primitives for NexaOS tools modules.
// Only imported from *.client.tsx files — never rendered on the server.
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";

export type ToolLocale = "fa-IR" | "en-US";
export interface ToolProps { locale: ToolLocale }

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function FileDrop({ accept, multiple = false, onFiles, label }: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label: string;
}) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDrag(false);
    const list = event.dataTransfer.files;
    if (list && list.length > 0) onFiles(Array.from(list));
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`tool-drop${drag ? " tool-drop-active" : ""}`}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(event) => { event.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={handleDrop}
      aria-label={label}
    >
      <span className="tool-drop-glyph" aria-hidden="true">⇪</span>
      <span className="tool-drop-text">{label}</span>
      <input ref={inputRef} type="file" accept={accept} multiple={multiple} className="tool-hidden-input"
        onChange={(event) => {
          const list = event.target.files;
          if (list && list.length > 0) onFiles(Array.from(list));
          event.target.value = "";
        }} />
    </div>
  );
}

export function DownloadButton({ blob, filename, label }: { blob: Blob; filename: string; label: string }) {
  return (
    <button type="button" className="button button-primary" onClick={() => triggerDownload(blob, filename)}>
      {label} · {filename}
    </button>
  );
}

export function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button type="button" className="button button-secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch { /* clipboard unavailable */ }
      }}>
      {copied ? copiedLabel : label}
    </button>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return <div className="notice notice-error" role="alert">{message}</div>;
}

export function StatRow({ label, value, tone }: { label: string; value: string; tone?: "accent" }) {
  return (
    <div className={`tool-stat${tone === "accent" ? " tool-stat-accent" : ""}`}>
      <p className="tool-stat-value">{value}</p>
      <p className="tool-stat-label">{label}</p>
    </div>
  );
}

export function FieldLabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <label className="tool-field">
      <span className="tool-field-label">{children}</span>
      {hint ? <span className="tool-field-hint">{hint}</span> : null}
    </label>
  );
}
