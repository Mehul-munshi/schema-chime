import { useMemo } from 'react';

function parseJsonSafe(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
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
    } else if (JSON.stringify(bVal) !== JSON.stringify(lVal)) {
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

function typeClass(type, dark) {
  switch (type) {
    case 'added':
      return dark
        ? 'bg-emerald-500/15 text-emerald-300 border-l-2 border-emerald-400'
        : 'bg-emerald-50 text-emerald-700 border-l-2 border-emerald-200';
    case 'removed':
      return dark
        ? 'bg-rose-500/15 text-rose-300 border-l-2 border-rose-400'
        : 'bg-rose-50 text-rose-700 border-l-2 border-rose-200';
    case 'changed':
      return dark
        ? 'bg-amber-500/15 text-amber-300 border-l-2 border-amber-400'
        : 'bg-amber-50 text-amber-700 border-l-2 border-amber-200';
    default:
      return dark ? 'text-slate-300' : 'text-slate-700';
  }
}

export default function JsonDiffViewer({ baselineRaw, latestRaw, label }) {
  const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const diff = useMemo(() => diffJson(baselineRaw, latestRaw), [baselineRaw, latestRaw]);

  const renderLine = (line) => {
    const valueStr = typeof line.value === 'object' && line.value !== null
      ? JSON.stringify(line.value)
      : String(line.value ?? '');
    const cls = typeClass(line.type, dark);
    return (
      <div key={line.key} className={`flex items-start gap-2 pl-2 pr-2 py-1 ${cls} border-r-0`}>
        <span className="w-2 h-auto rounded-l-full flex-shrink-0 mt-0.5" />
        <span className="font-mono text-xs tabular-nums whitespace-pre break-words">{line.key}: {valueStr}</span>
      </div>
    );
  };

  if (!diff.hasDrift) {
    return (
      <div className="bg-[#0B1120] text-slate-100 rounded-xl shadow-md border border-slate-800 overflow-hidden flex flex-col">
        <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold tracking-tight text-slate-100">{label}</h3>
          <span className="text-[10px] font-medium text-emerald-400 uppercase tracking-wider">No drift detected</span>
        </div>
        <pre className="p-6 overflow-auto font-mono tabular-nums text-xs text-slate-300 max-h-96 scrollbar-hide">
          {JSON.stringify(parseJsonSafe(baselineRaw) ?? {}, null, 2)}
        </pre>
      </div>
    );
  }

  return (
    <div className="bg-[#0B1120] text-slate-100 rounded-xl shadow-md border border-slate-800 overflow-hidden flex flex-col">
      <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-tight text-slate-100">{label}</h3>
        <div className="flex items-center gap-2">
          {diff.counts.added > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <span className="w-1 h-1 rounded-full bg-emerald-400" /> +{diff.counts.added} added
            </span>
          )}
          {diff.counts.removed > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/30">
              <span className="w-1 h-1 rounded-full bg-rose-400" /> -{diff.counts.removed} removed
            </span>
          )}
          {diff.counts.changed > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <span className="w-1 h-1 rounded-full bg-amber-400" /> ~{diff.counts.changed} changed
            </span>
          )}
        </div>
      </div>
      <pre className="p-6 overflow-auto font-mono tabular-nums text-xs max-h-96 scrollbar-hide">
        {diff.lines.map(renderLine)}
      </pre>
    </div>
  );
}