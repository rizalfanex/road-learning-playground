const fs = require('fs');
const path = require('path');

const root = process.cwd();

function read(filePath) {
  return fs.readFileSync(path.join(root, filePath), 'utf8');
}

function write(filePath, content) {
  fs.writeFileSync(path.join(root, filePath), content, 'utf8');
  console.log('updated ' + filePath);
}

write('src/components/ActivityLog.tsx', `
import { useEffect, useRef, useState } from 'react';

export interface ActivityLogEntry {
  id: number;
  time: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface ActivityLogProps {
  logs: ActivityLogEntry[];
}

export function ActivityLog({ logs }: ActivityLogProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    if (!autoScroll || !bodyRef.current) {
      return;
    }

    bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [logs, autoScroll]);

  return (
    <section className="training-terminal" aria-label="Real-time training log">
      <div className="terminal-header compact">
        <strong>[Log]</strong>
        <button
          type="button"
          className={autoScroll ? 'terminal-scroll-button active' : 'terminal-scroll-button'}
          onClick={() => setAutoScroll((current) => !current)}
        >
          Auto-scroll {autoScroll ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="terminal-body" ref={bodyRef}>
        {logs.map((log) => (
          <div className={'terminal-line ' + log.tone} key={log.id}>
            <span className="terminal-time">[{log.time}]</span>
            <span className="terminal-tag">{tagLabel(log.tone)}</span>
            <span className="terminal-text">{log.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function tagLabel(tone: ActivityLogEntry['tone']) {
  if (tone === 'success') {
    return '[OK]';
  }

  if (tone === 'warning') {
    return '[WARN]';
  }

  return '[INFO]';
}
`);

let app = read('src/App.tsx');

app = app.replace(
  `    setActivityLogs((current) => [
      {
        id: logIdRef.current,
        time,
        text,
        tone,
      },
      ...current,
    ].slice(0, 12));`,
  `    setActivityLogs((current) => [
      ...current.slice(-59),
      {
        id: logIdRef.current,
        time,
        text,
        tone,
      },
    ]);`,
);

write('src/App.tsx', app);

let css = read('src/styles/global.css');

css += `

/* Cleaner terminal log header + auto-scroll control */
.terminal-header.compact {
  justify-content: space-between;
  gap: 12px;
  padding: 9px 14px;
}

.terminal-header.compact strong {
  color: #e5e7eb;
  font-size: 0.88rem;
  letter-spacing: 0.02em;
}

.terminal-dots {
  display: none !important;
}

.terminal-scroll-button {
  min-height: 28px;
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 0 10px;
  color: #94a3b8;
  background: #020617;
  font-family:
    "Cascadia Mono",
    "Consolas",
    "Courier New",
    monospace;
  font-size: 0.72rem;
  box-shadow: none;
}

.terminal-scroll-button:hover {
  transform: none;
  border-color: #64748b;
  background: #0f172a;
  box-shadow: none;
}

.terminal-scroll-button.active {
  color: #dbeafe;
  border-color: #475569;
  background: #111827;
}

.terminal-body {
  scroll-behavior: smooth;
}
`;

write('src/styles/global.css', css);

console.log('');
console.log('Log header simplified and auto-scroll behavior added.');
console.log('Next: run npm run build.');