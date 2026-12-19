import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  deleteEndpoint,
  fetchAlerts,
  fetchEndpoints,
  resolveAlert,
  triggerEndpointCheck,
} from '../api';

function formatDateTime(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function formatInterval(seconds) {
  if (!seconds) return '—';
  if (seconds >= 3600 && seconds % 3600 === 0) return `${seconds / 3600}h`;
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60}m`;
  return `${seconds}s`;
}

export default function HomepageDashboard({ searchQuery = '' }) {
  const navigate = useNavigate();
  const [endpoints, setEndpoints] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [runningId, setRunningId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [resolvingAlertId, setResolvingAlertId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [endpointData, alertData] = await Promise.all([
        fetchEndpoints(),
        fetchAlerts(),
      ]);
      setEndpoints(Array.isArray(endpointData) ? endpointData : []);
      setAlerts(Array.isArray(alertData) ? alertData : []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRunNow = async (endpointId) => {
    setRunningId(endpointId);
    setActionError('');
    try {
      await triggerEndpointCheck(endpointId);
      await loadDashboard();
    } catch (err) {
      setActionError(err.message || 'Failed to run manual check.');
    } finally {
      setRunningId(null);
    }
  };

  const handleDelete = async (endpointId) => {
    setDeletingId(endpointId);
    setActionError('');
    try {
      await deleteEndpoint(endpointId);
      setEndpoints((prev) => prev.filter((ep) => ep.endpointId !== endpointId));
      setAlerts((prev) => prev.filter((a) => a.endpointId !== endpointId));
    } catch (err) {
      setActionError(err.message || 'Failed to delete endpoint.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleResolveAlert = async (alertId) => {
    setResolvingAlertId(alertId);
    setActionError('');
    try {
      const updated = await resolveAlert(alertId);
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
    } catch (err) {
      setActionError(err.message || 'Failed to resolve alert.');
    } finally {
      setResolvingAlertId(null);
    }
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredEndpoints = endpoints.filter(
    (ep) =>
      !query ||
      ep.endpointUrl?.toLowerCase().includes(query) ||
      ep.httpMethod?.toLowerCase().includes(query) ||
      ep.status?.toLowerCase().includes(query)
  );

  const methodBadgeClass = (method) => {
    switch (method) {
      case 'GET':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-500/30';
      case 'POST':
        return 'bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-900/20 dark:text-sky-400 dark:border-sky-500/30';
      case 'PUT':
        return 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-500/30';
      case 'DELETE':
        return 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-500/30';
      default:
        return 'bg-slate-50 text-slate-700 border border-slate-200 dark:bg-slate-800/50 dark:text-slate-300 dark:border-white/10';
    }
  };

  const healthyCount = endpoints.filter((ep) => ep.status === 'HEALTHY').length;
  const driftCount = endpoints.filter((ep) => ep.status === 'DRIFT_DETECTED').length;
  const unresolvedAlerts = alerts.filter((a) => a.status === 'UNRESOLVED');

  return (
    <main className="w-full max-w-[1800px] mx-auto px-6 lg:px-8 pt-6 pb-10 space-y-6 min-h-screen bg-[#F8FAFC] dark:bg-[#090D16] dark:bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_60%)] text-slate-900 dark:text-slate-100">
      {(error || actionError) && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-4 dark:bg-rose-900/20 dark:border-rose-500/30 dark:text-rose-400">
          <span>{error || actionError}</span>
          {error && (
            <button
              onClick={loadDashboard}
              className="px-3 py-1 rounded bg-red-100 hover:bg-red-200 text-red-800 text-xs font-medium transition shrink-0 dark:bg-rose-900/30 dark:hover:bg-rose-500/30 dark:text-rose-300"
            >
              Retry
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="border-t-2 border-indigo-500 bg-white border border-slate-200/80 rounded-lg shadow-sm p-4 flex flex-col justify-between dark:bg-[#111827]/90 dark:border-white/10 dark:border-indigo-400 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
          <h3 className="text-xs font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">Monitored Endpoints</h3>
          <p className="text-2xl font-bold tracking-tight font-mono tabular-nums text-indigo-600 dark:text-indigo-400">{loading ? '—' : endpoints.length}</p>
        </div>
        <div className="border-t-2 border-emerald-500 bg-white border border-slate-200/80 rounded-lg shadow-sm p-4 flex flex-col justify-between dark:bg-[#111827]/90 dark:border-white/10 dark:border-emerald-400 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
          <h3 className="text-xs font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">Schema Healthy</h3>
          <p className="text-2xl font-bold tracking-tight font-mono tabular-nums text-green-600 dark:text-green-400">{loading ? '—' : healthyCount}</p>
        </div>
        <div className="border-t-2 border-rose-500 bg-white border border-slate-200/80 rounded-lg shadow-sm p-4 flex flex-col justify-between dark:bg-[#111827]/90 dark:border-white/10 dark:border-rose-400 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
          <h3 className="text-xs font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">Drift Detected</h3>
          <p className="text-2xl font-bold tracking-tight font-mono tabular-nums text-red-600 dark:text-red-400">{loading ? '—' : driftCount}</p>
        </div>
        <div className="border-t-2 border-amber-500 bg-white border border-slate-200/80 rounded-lg shadow-sm p-4 flex flex-col justify-between dark:bg-[#111827]/90 dark:border-white/10 dark:border-amber-400 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
          <h3 className="text-xs font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">Unresolved Alerts</h3>
          <p className="text-2xl font-bold tracking-tight font-mono tabular-nums text-amber-600 dark:text-amber-400">{loading ? '—' : unresolvedAlerts.length}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-lg shadow-sm overflow-hidden dark:bg-[#111827]/90 dark:border-white/10 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)]">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between dark:border-white/10 dark:bg-[#111827]/50">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">Monitored Endpoints Table</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {filteredEndpoints.length} endpoint{filteredEndpoints.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={loadDashboard}
              disabled={loading}
              className="px-3 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100 text-slate-700 disabled:opacity-50 transition dark:border-white/10 dark:hover:bg-white/[0.03] dark:text-slate-300"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto p-4">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm dark:text-slate-400">Loading monitored endpoints...</div>
          ) : filteredEndpoints.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm dark:text-slate-400">
              {endpoints.length === 0
                ? 'No endpoints registered yet. Click "Add API Endpoint" to get started.'
                : 'No endpoints found matching your search.'}
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 dark:bg-[#111827]/50 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Method</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Endpoint URL</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Schema Status</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Interval</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Last Checked</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 text-right uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {filteredEndpoints.map((ep) => {
                  const isHealthy = ep.status === 'HEALTHY';
                  const isRunning = runningId === ep.endpointId;
                  const isDeleting = deletingId === ep.endpointId;
                  return (
                    <tr key={ep.endpointId} className="hover:bg-slate-50 transition dark:hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono tabular-nums uppercase ${methodBadgeClass(ep.httpMethod)}`}
                        >
                          {ep.httpMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 break-all">{ep.endpointUrl}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`relative pl-3 pr-2 py-1 rounded-full text-xs font-medium border ${isHealthy ? 'bg-green-100 text-green-700 border-green-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30' : 'bg-red-100 text-red-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30'}`}
                        >
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full animate-pulse bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />
                          {isHealthy ? 'Healthy' : 'Drift Detected'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatInterval(ep.pollingIntervalSeconds)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatDateTime(ep.lastCheckedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => navigate(`/endpoints/${ep.endpointId}`)}
                            className="px-3 py-1.5 text-xs border border-slate-300 rounded hover:bg-slate-100 text-slate-700 transition dark:border-white/10 dark:hover:bg-white/[0.03] dark:text-slate-300"
                          >
                            Inspect Diff
                          </button>
                          <button
                            onClick={() => handleRunNow(ep.endpointId)}
                            disabled={isRunning || isDeleting}
                            className="px-3 py-1.5 text-xs border border-slate-300 rounded hover:bg-slate-100 text-slate-700 disabled:opacity-50 transition dark:border-white/10 dark:hover:bg-white/[0.03] dark:text-slate-300"
                          >
                            {isRunning ? 'Running...' : 'Run Now'}
                          </button>
                          <button
                            onClick={() => handleDelete(ep.endpointId)}
                            disabled={isDeleting || isRunning}
                            className="px-3 py-1.5 text-xs border border-slate-300 rounded hover:bg-red-50 text-red-600 hover:text-red-700 disabled:opacity-50 transition dark:border-white/10 dark:hover:bg-white/[0.03] dark:text-slate-300 dark:hover:text-red-400"
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="bg-white border border-slate-200/80 rounded-lg shadow-sm overflow-hidden dark:bg-[#111827]/90 dark:border-white/10 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)]">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between dark:border-white/10 dark:bg-[#111827]/50">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">Drift Alerts</h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {alerts.length} alert{alerts.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto p-4">
          {loading ? (
            <div className="p-6 text-center text-slate-500 text-sm dark:text-slate-400">Loading alerts...</div>
          ) : alerts.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm dark:text-slate-400">No drift alerts recorded.</div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 dark:bg-[#111827]/50 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Endpoint</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Breaking Changes</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Detected At</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Email</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 uppercase">Status</th>
                  <th className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 dark:text-slate-400 text-right uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {alerts.map((alert) => {
                  const isResolved = alert.status === 'RESOLVED';
                  const isResolving = resolvingAlertId === alert.id;
                  return (
                    <tr key={alert.id} className="hover:bg-slate-50 transition dark:hover:bg-white/[0.03]">
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-900 dark:text-slate-100 break-all">
                        <button
                          onClick={() => navigate(`/endpoints/${alert.endpointId}`)}
                          className="text-indigo-600 hover:underline text-left dark:text-indigo-400"
                        >
                          {alert.endpointUrl}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{alert.breakingChangeSummary}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">{formatDateTime(alert.detectedAt)}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {alert.emailSent ? `Sent (${alert.emailSentTo})` : 'Not sent'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            isResolved ? 'bg-green-100 text-green-700 border-green-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30' : 'bg-red-100 text-red-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30'
                          } border`}
                        >
                          {alert.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!isResolved && (
                          <button
                            onClick={() => handleResolveAlert(alert.id)}
                            disabled={isResolving}
                            className="px-3 py-1.5 text-xs border border-slate-300 rounded hover:bg-slate-100 text-slate-700 disabled:opacity-50 transition dark:border-white/10 dark:hover:bg-white/[0.03] dark:text-slate-300"
                          >
                            {isResolving ? 'Resolving...' : 'Resolve'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  );
}

HomepageDashboard.propTypes = {
  searchQuery: PropTypes.string,
};
