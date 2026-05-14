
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
