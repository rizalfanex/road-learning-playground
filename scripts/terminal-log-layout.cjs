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

let trackFactory = read('src/tracks/trackFactory.ts');

trackFactory = trackFactory.replace(
  "{ id: 'neonLoop', name: 'Neon Loop' }",
  "{ id: 'neonLoop', name: 'Practice Loop' }",
);

trackFactory = trackFactory.replace(
  "name: 'Neon Loop',",
  "name: 'Practice Loop',",
);

write('src/tracks/trackFactory.ts', trackFactory);

write('src/components/ActivityLog.tsx', `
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
  return (
    <section className="training-terminal" aria-label="Real-time AI training log">
      <div className="terminal-header">
        <div className="terminal-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div>
          <strong>training-log.cmd</strong>
          <small>real-time neuroevolution feedback</small>
        </div>
      </div>

      <div className="terminal-body">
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
  `          <div className="notice-bar">{notice}</div>
        </div>

        <aside className="side-panel">`,
  `          <div className="notice-bar">{notice}</div>
          <ActivityLog logs={activityLogs} />
        </div>

        <aside className="side-panel">`,
);

app = app.replace(/\s*<ActivityLog logs=\{activityLogs\} \/>\s*<\/aside>/, `
        </aside>`);

write('src/App.tsx', app);

let css = read('src/styles/global.css');

css += `

/* Terminal-style training log placed below the simulation canvas */
.training-terminal {
  margin: 0;
  border-top: 1px solid #1e293b;
  background: #020617;
  color: #dbeafe;
  font-family:
    "Cascadia Mono",
    "Consolas",
    "Courier New",
    monospace;
}

.terminal-header {
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.22);
  padding: 10px 14px;
  background: #0f172a;
}

.terminal-header strong {
  display: block;
  color: #f8fafc;
  font-size: 0.86rem;
  line-height: 1.2;
}

.terminal-header small {
  display: block;
  margin-top: 2px;
  color: #94a3b8;
  font-size: 0.72rem;
}

.terminal-dots {
  display: flex;
  gap: 6px;
}

.terminal-dots span {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: #64748b;
}

.terminal-dots span:nth-child(1) {
  background: #ef4444;
}

.terminal-dots span:nth-child(2) {
  background: #f59e0b;
}

.terminal-dots span:nth-child(3) {
  background: #22c55e;
}

.terminal-body {
  display: grid;
  align-content: start;
  gap: 4px;
  height: 210px;
  overflow: auto;
  padding: 12px 14px;
  background:
    linear-gradient(rgba(15, 23, 42, 0.72), rgba(2, 6, 23, 0.94)),
    #020617;
}

.terminal-line {
  display: grid;
  grid-template-columns: 92px 58px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
  color: #cbd5e1;
  font-size: 0.78rem;
  line-height: 1.55;
  white-space: normal;
}

.terminal-time {
  color: #64748b;
}

.terminal-tag {
  font-weight: 800;
}

.terminal-line.info .terminal-tag {
  color: #60a5fa;
}

.terminal-line.success .terminal-tag {
  color: #4ade80;
}

.terminal-line.warning .terminal-tag {
  color: #fb923c;
}

.terminal-text {
  color: #dbeafe;
}

.terminal-body::-webkit-scrollbar {
  width: 8px;
}

.terminal-body::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: #334155;
}

.terminal-body::-webkit-scrollbar-track {
  background: #020617;
}

/* Hide old activity-panel styling if a previous patch left it unused. */
.activity-panel {
  display: none;
}

@media (max-width: 760px) {
  .terminal-line {
    grid-template-columns: 1fr;
    gap: 2px;
  }

  .terminal-body {
    height: 240px;
  }
}
`;

write('src/styles/global.css', css);

console.log('');
console.log('Track name updated and learning log moved below the simulation as a terminal panel.');
console.log('Next: run npm run build.');