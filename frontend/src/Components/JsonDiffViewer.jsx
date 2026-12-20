import { useMemo } from 'react';
import { useTheme } from '../theme/ThemeContext';

function parseJsonSafe(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Stable stringify that sorts keys recursively for deterministic comparison
function stableStringify(value) {
  if (value === null) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map(k => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return String(value);
}

function diffJson(baselineRaw, latestRaw) {
  const baseline = parseJsonSafe(baselineRaw);
  const latest = parseJsonSafe(latestRaw);

  if (!baseline || !latest) {
    return { lines: [], hasDrift: false };
  }

  const baselineKeys = new Set(Object.keys(baseline));
  const latestKeys = new Set(Object.keys(latest));
  const allKeys = new Set([...baselineKeys, ...latestKeys]);

  const lines = [];
  for (const key of allKeys) {
    const bVal = baseline[key];
    const lVal = latest[key];

    if (!baselineKeys.has(key)) {
      lines.push({ key, type: 'added', value: lVal });
    } else if (!latestKeys.has(key)) {
      lines.push({ key, type: 'removed', value: bVal });
    } else if (stableStringify(bVal) !== stableStringify(lVal)) {
      lines.push({ key, type: 'changed', value: lVal, baselineValue: bVal });
    } else {
      lines.push({ key, type: 'unchanged', value: lVal });
    }
  }

  const added = lines.filter(l => l.type === 'added').length;
  const removed = lines.filter(l => l.type === 'removed').length;
  const changed = lines.filter(l => l.type === 'changed').length;

  return {
    lines,
    hasDrift: added > 0 || removed > 0 || changed > 0,
    counts: { added, removed, changed },
  };
}

// Syntax-highlight a JSON value into JSX spans (VS Code style).
// Uses Tailwind `dark:` variants so it follows the document .dark class.
function renderJsonValue(value) {
  if (value === null) {
    return <span className="text-slate-500 dark:text-slate-500">null</span>;
  }
  if (typeof value === 'boolean') {
    return <span className="text-purple-600 dark:text-purple-400">{String(value)}</span>;
  }
  if (typeof value === 'number') {
    return <span className="text-purple-600 dark:text-purple-400">{value}</span>;
  }
  if (typeof value === 'string') {
    return <span className="text-amber-600 dark:text-amber-400">"{value}"</span>;
  }
  if (Array.isArray(value)) {
    return (
      <span className="text-slate-500 dark:text-slate-500">[
        {value.map((v, i) => (
          <span key={i} className="text-slate-500 dark:text-slate-500">{i > 0 ? ', ' : ''}</span>
        ))}
        {value.map((v, i) => (
          <span key={i}>
            {renderJsonValue(v)}
            <span className="text-slate-500 dark:text-slate-500">{i < value.length - 1 ? ',' : ''}</span>
          </span>
        ))}
        ]</span>
    );
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    return (
      <span className="text-slate-500 dark:text-slate-500">
        {'{'}
        {keys.map((k, i) => (
          <span key={k} className="whitespace-nowrap">
            <span className="text-blue-600 dark:text-blue-400">{JSON.stringify(k)}</span>
            <span className="text-slate-500 dark:text-slate-500">:</span>{' '}
            {renderJsonValue(value[k])}
            <span className="text-slate-500 dark:text-slate-500">{i < keys.length - 1 ? ',' : ''}</span>
          </span>
        ))}
        {'}'}
      </span>
    );
  }
  return <span className="text-slate-500 dark:text-slate-500">{String(value)}</span>;
}

function typeClass(type, dark) {
  switch (type) {
    case 'added':
      return dark ? 'bg-emerald-500/15' : 'bg-emerald-50';
    case 'removed':
      return dark ? 'bg-rose-500/15' : 'bg-rose-50';
    case 'changed':
      return dark ? 'bg-amber-500/10' : 'bg-amber-50';
    default:
      return '';
  }
}

function gutterMarker(type) {
  switch (type) {
    case 'added':
      return <span className="text-emerald-700 dark:text-emerald-400 font-mono text-[11px] w-4 text-right">+</span>;
    case 'removed':
      return <span className="text-rose-700 dark:text-rose-400 font-mono text-[11px] w-4 text-right">-</span>;
    default:
      return <span className="text-slate-500 dark:text-slate-600 font-mono text-[11px] w-4 text-right">Â·</span>;
  }
}

export default function JsonDiffViewer({ baselineRaw, latestRaw, label }) {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const diff = useMemo(() => diffJson(baselineRaw, latestRaw), [baselineRaw, latestRaw]);

  const renderLine = (line, index) => {
    const valueStr =
      typeof line.value === 'object' && line.value !== null
        ? renderJsonValue(line.value)
        : renderJsonValue(line.value ?? '');

    return (
      <div key={line.key} className={`flex items-start gap-0 ${typeClass(line.type, dark)} border-r-0`}>
        <span className="font-mono text-[13px] leading-6 py-0.5 px-2 whitespace-nowrap min-w-[3ch] text-right text-slate-500 dark:text-slate-500 border-r border-slate-200 dark:border-white/5">
          {index + 1}
        </span>
        <span className="font-mono text-[13px] leading-6 py-0.5 px-1 whitespace-nowrap w-4">{gutterMarker(line.type)}</span>
        <span className={`font-mono text-[13px] leading-6 py-0.5 pl-2 pr-2 whitespace-pre-wrap break-words ${line.type === 'added' ? 'text-emerald-600 dark:text-emerald-400' : line.type === 'removed' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-300'}`}>
          <span className="text-blue-600 dark:text-blue-400">{JSON.stringify(line.key)}</span>:{' '}
          {valueStr}
        </span>
      </div>
    );
  };

  const editorClasses = dark
    ? 'bg-[#0d1117] text-slate-300 rounded-xl shadow-md border border-[#30363d] overflow-hidden flex flex-col'
    : 'bg-white text-slate-900 rounded-xl shadow-md border border-slate-200 overflow-hidden flex flex-col';

  const headerClasses = dark
    ? 'px-6 py-3 border-b border-[#30363d] dark:border-white/10 bg-[#161b22] flex items-center justify-between'
    : 'px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between';

  const contentClasses = dark ? 'bg-[#0d1117] text-slate-300 max-h-96 overflow-y-auto scrollbar-hide' : 'bg-white text-slate-800 max-h-96 overflow-y-auto scrollbar-hide';

  if (!diff.hasDrift) {
    return (
      <div className={editorClasses}>
        <div className={headerClasses}>
          <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">{label}</h3>
          <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">No drift detected</span>
        </div>
        <pre className={`${contentClasses} p-6 font-mono text-[13px] leading-6 whitespace-pre-wrap break-words`}>
          {JSON.stringify(parseJsonSafe(baselineRaw) ?? {}, null, 2)}
        </pre>
      </div>
    );
  }

  return (
    <div className={editorClasses}>
      <div className={headerClasses}>
        <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">{label}</h3>
        <div className="flex items-center gap-2">
          {diff.counts.added > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30">
              <span className="w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400" /> +{diff.counts.added} added
            </span>
          )}
          {diff.counts.removed > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30">
              <span className="w-1 h-1 rounded-full bg-rose-600 dark:bg-rose-400" /> -{diff.counts.removed} removed
            </span>
          )}
          {diff.counts.changed > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30">
              <span className="w-1 h-1 rounded-full bg-amber-600 dark:bg-amber-400" /> ~{diff.counts.changed} changed
            </span>
          )}
        </div>
      </div>
      <pre className={`${contentClasses} p-0`}>{diff.lines.map(renderLine)}</pre>
    </div>
  );
}
