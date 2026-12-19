import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  acceptEndpointBaseline,
  fetchAlerts,
  fetchEndpointDetail,
  triggerEndpointCheck,
} from '../api';

function formatJson(raw) {
  if (!raw) return 'No data available yet.';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

export default function EndpointDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [checking, setChecking] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [copiedPanel, setCopiedPanel] = useState<'baseline' | 'latest' | null>(null);

  const copyToClipboard = async (panel, text) => {
    await navigator.clipboard.writeText(text);
    setCopiedPanel(panel);
    setTimeout(() => setCopiedPanel(null), 2000);
  };

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [endpointData, allAlerts] = await Promise.all([
        fetchEndpointDetail(id),
        fetchAlerts(),
      ]);
      setDetail(endpointData);
      const endpointAlerts = Array.isArray(allAlerts)
        ? allAlerts.filter((a) => String(a.endpointId) === String(id) && a.status === 'UNRESOLVED')
        : [];
      setAlerts(endpointAlerts);
    } catch (err) {
      setError(err.message || 'Failed to load endpoint details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleRunCheck = async () => {
    setChecking(true);
    setActionError('');
    try {
      const updated = await triggerEndpointCheck(id);
      setDetail(updated);
      const allAlerts = await fetchAlerts();
      setAlerts(
        Array.isArray(allAlerts)
          ? allAlerts.filter((a) => String(a.endpointId) === String(id) && a.status === 'UNRESOLVED')
          : []
      );
    } catch (err) {
      setActionError(err.message || 'Failed to trigger manual check.');
    } finally {
      setChecking(false);
    }
  };

  const handleAcceptBaseline = async () => {
    setAccepting(true);
    setActionError('');
    try {
      const updated = await acceptEndpointBaseline(id);
      setDetail(updated);
      setAlerts([]);
    } catch (err) {
      setActionError(err.message || 'Failed to accept new baseline.');
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full mist-mesh dark:bg-[#090D16] text-slate-900 dark:text-slate-100 p-8 text-center text-sm text-slate-500">
        Loading endpoint details...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="min-h-screen w-full mist-mesh dark:bg-[#090D16] text-slate-900 dark:text-slate-100 p-8 max-w-2xl mx-auto space-y-4">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error || 'Endpoint not found.'}
        </div>
        <div className="flex gap-3">
          <button
            onClick={loadDetail}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition"
          >
            Retry
          </button>
          <Link to="/" className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 transition">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isHealthy = detail.status === 'HEALTHY';
  const driftItems = alerts.flatMap((a) =>
    (a.breakingChangeSummary || '')
      .split('; ')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const history = Array.isArray(detail.recentHistory) ? detail.recentHistory : [];

  return (
    <div className="min-h-screen w-full mist-mesh dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-8 pt-6 pb-10 space-y-6">
        {actionError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm dark:bg-rose-900/20 dark:border-rose-500/30 dark:text-rose-400">
            {actionError}
          </div>
        )}

        {/* Endpoint header card */}
        <div className="bg-white border border-slate-200/80 shadow-sm shadow-slate-100/50 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex flex-col md:flex-row md:items-center justify-between gap-3 dark:border-white/10 dark:bg-[#111827]/50">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Endpoint Detail</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Schema drift monitoring for endpoint <span className="font-medium">#{detail.endpointId}</span>
              </p>
            </div>
            <Link to="/" className="text-sm text-indigo-600 hover:text-indigo-700 underline hover:no-underline dark:text-indigo-400 dark:hover:text-indigo-300">
              ← Back to Dashboard
            </Link>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-50 rounded-xl p-3 dark:bg-[#0F172A]">
              <p className="text-xs font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">Method</p>
              <p className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{detail.httpMethod}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 dark:bg-[#0F172A]">
              <p className="text-xs font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">URL</p>
              <p className="font-mono tabular-nums text-slate-900 dark:text-slate-100 break-all">{detail.endpointUrl}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 dark:bg-[#0F172A]">
              <p className="text-xs font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">Last Checked</p>
              <p className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{formatDateTime(detail.lastCheckedAt)}</p>
            </div>
            <div className={`${isHealthy ? 'bg-indigo-50 dark:bg-indigo-900/20' : 'bg-rose-50 dark:bg-rose-900/20'} rounded-xl p-3 flex items-center gap-2`}>
              <span
                className={`w-2 h-2 rounded-full ${isHealthy ? 'bg-green-500' : 'bg-red-500'}`}
                aria-label={detail.status}
              />
              <span className={`text-xs font-medium uppercase tracking-wide ${isHealthy ? 'text-green-800 dark:text-emerald-400' : 'text-red-800 dark:text-rose-400'}`}>
                {isHealthy ? 'Healthy' : 'Drift Detected'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={handleRunCheck}
            disabled={checking || accepting}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition dark:border-white/10 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-white/[0.05]"
          >
            {checking ? 'Running Check...' : 'Run Check Now'}
          </button>
          <button
            onClick={handleAcceptBaseline}
            disabled={accepting || checking || !detail.latestPayloadJson || isHealthy}
            title={isHealthy ? 'Schema already matches baseline' : undefined}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 shadow-sm shadow-indigo-500/30 transition dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {accepting ? 'Accepting...' : 'Accept New Baseline'}
          </button>
        </div>

        {/* Drift Summary (What Broke) alert card */}
        {(!isHealthy || driftItems.length > 0) && (
          <div className="bg-white border border-red-100/80 shadow-sm shadow-slate-100/50 rounded-xl overflow-hidden dark:bg-[#111827]/90 dark:border-white/10 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)]">
            <div className="px-6 py-4 border-b border-red-100 bg-red-50 flex items-start gap-3 dark:border-white/10 dark:bg-[#111827]/50">
              <div className="w-2 h-2 rounded-full bg-rose-500" />
              <div>
                <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">Drift Summary</h3>
                <p className="text-xs text-red-700 dark:text-rose-400 mt-1">What Broke — schema mismatches vs. accepted baseline</p>
              </div>
            </div>
            <div className="p-6 space-y-3">
              {driftItems.length > 0 ? (
                <ul className="list-disc list-inside space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {driftItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400">Schema drift detected. Review the baseline vs. latest payload below.</p>
              )}
            </div>
          </div>
        )}

        {/* JSON comparison: Expected Baseline Schema vs Latest Response Payload */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#0B1120] text-slate-100 rounded-xl shadow-md border border-slate-800 overflow-hidden flex flex-col">
            <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight text-slate-100">Expected Baseline Schema</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard('baseline', detail.baselineSchemaJson || '')}
                  disabled={copiedPanel === 'baseline'}
                  className="px-2 py-1 rounded text-[10px] font-medium border border-slate-700 bg-[#111827] text-slate-400 hover:bg-[#1a1f2e] transition"
                  title="Copy schema"
                >
                  {copiedPanel === 'baseline' ? 'Copied!' : 'Copy'}
                </button>
                <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">application/json</span>
              </div>
            </div>
            <pre className="p-6 overflow-auto font-mono tabular-nums text-xs text-slate-300 max-h-96 scrollbar-hide">
              {formatJson(detail.baselineSchemaJson)}
            </pre>
          </div>
          <div className="bg-[#0B1120] text-slate-100 rounded-xl shadow-md border border-slate-800 overflow-hidden flex flex-col">
            <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight text-slate-100">Latest Response Payload</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard('latest', detail.latestPayloadJson || '')}
                  disabled={copiedPanel === 'latest'}
                  className="px-2 py-1 rounded text-[10px] font-medium border border-slate-700 bg-[#111827] text-slate-400 hover:bg-[#1a1f2e] transition"
                  title="Copy payload"
                >
                  {copiedPanel === 'latest' ? 'Copied!' : 'Copy'}
                </button>
                <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">application/json</span>
              </div>
            </div>
            <pre className="p-6 overflow-auto font-mono tabular-nums text-xs text-slate-300 max-h-96 scrollbar-hide">
              {formatJson(detail.latestPayloadJson)}
            </pre>
          </div>
        </div>

        {/* Recent Check History table */}
        <div className="bg-white border border-slate-200/80 shadow-sm shadow-slate-100/50 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 dark:border-white/10 dark:bg-[#111827]/50">
            <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">Recent Check History</h3>
          </div>
          <div className="overflow-x-auto p-4">
            {history.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-sm dark:text-slate-400">No checks recorded yet.</div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Timestamp</th>
                    <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500 text-right">HTTP Status</th>
                    <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500 text-right">Latency</th>
                    <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500 text-right">Schema Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  {history.map((check) => {
                    const badgeClass =
                      check.schemaResult === 'HEALTHY'
                        ? 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/15 dark:text-indigo-400 dark:border-indigo-500/30 border-indigo-100'
                        : check.schemaResult === 'ERROR'
                          ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/15 dark:text-amber-400 dark:border-amber-500/30 border-amber-100'
                          : 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/15 dark:text-rose-400 dark:border-rose-500/30 border-rose-100';
                    return (
                      <tr key={check.id} className="hover:bg-slate-50 transition dark:hover:bg-white/[0.03]">
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatDateTime(check.checkedAt)}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 text-right">{check.httpStatus ?? '—'}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 text-right">
                          {check.latencyMs != null ? `${check.latencyMs}ms` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${badgeClass}`}>
                            {check.schemaResult}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

