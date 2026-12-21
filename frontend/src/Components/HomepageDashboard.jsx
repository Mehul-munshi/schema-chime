import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
  const queryClient = useQueryClient();

  const endpointsQuery = useQuery({
    queryKey: ['endpoints'],
    queryFn: ({ signal }) => fetchEndpoints(signal),
  });
  const alertsQuery = useQuery({
    queryKey: ['alerts'],
    queryFn: ({ signal }) => fetchAlerts(signal),
  });

  const endpoints = Array.isArray(endpointsQuery.data) ? endpointsQuery.data : [];
  const alerts = Array.isArray(alertsQuery.data) ? alertsQuery.data : [];

  const isLoading = endpointsQuery.isLoading || alertsQuery.isLoading;
  const error = endpointsQuery.error || alertsQuery.error;

  const refreshDashboard = () => {
    endpointsQuery.refetch();
    alertsQuery.refetch();
  };

  const [actionError, setActionError] = useState('');
  const [runningId, setRunningId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [resolvingAlertId, setResolvingAlertId] = useState(null);

  const runCheckMutation = useMutation({
    mutationFn: triggerEndpointCheck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['endpoints'] });
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteEndpoint,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['endpoints'] });
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: resolveAlert,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });

  const handleRunNow = async (endpointId) => {
    setRunningId(endpointId);
    setActionError('');
    try {
      await runCheckMutation.mutateAsync(endpointId);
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
      await deleteMutation.mutateAsync(endpointId);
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
      await resolveMutation.mutateAsync(alertId);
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
    <main className="w-full max-w-[1600px] mx-auto px-6 lg:px-8 pt-6 pb-10 space-y-6 min-h-screen mist-mesh dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      {(error || actionError) && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-4 dark:bg-rose-900/20 dark:border-rose-500/30 dark:text-rose-400">
          <span>{error || actionError}</span>
          {error && (
            <button
              onClick={refreshDashboard}
              className="px-3 py-1 rounded bg-red-100 hover:bg-red-200 text-red-800 text-xs font-medium transition shrink-0 dark:bg-rose-900/30 dark:hover:bg-rose-500/30 dark:text-rose-300"
            >
              Retry
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="bg-gradient-to-br from-indigo-50/80 to-white dark:bg-none dark:bg-[#111827] border border-indigo-100 dark:border-indigo-500/30 border-t-4 border-t-indigo-500 shadow-sm shadow-indigo-100/30 rounded-xl p-5 flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-indigo-200/40">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="text-xs font-medium tracking-wider text-indigo-600 uppercase">Monitored Endpoints</h3>
              <p className="text-3xl font-bold tracking-tight font-mono tabular-nums text-indigo-600 dark:text-indigo-400">{isLoading ? '—' : endpoints.length}</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-emerald-50/80 to-white dark:bg-none dark:bg-[#111827] border border-emerald-100 dark:border-emerald-500/30 border-t-4 border-t-emerald-500 shadow-sm shadow-emerald-100/30 rounded-xl p-5 flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-emerald-200/40">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="text-xs font-medium tracking-wider text-emerald-600 uppercase">Schema Healthy</h3>
              <p className="text-3xl font-bold tracking-tight font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{isLoading ? '—' : healthyCount}</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-rose-50/80 to-white dark:bg-none dark:bg-[#111827] border border-rose-100 dark:border-rose-500/30 border-t-4 border-t-rose-500 shadow-sm shadow-rose-100/30 rounded-xl p-5 flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-rose-200/40">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="text-xs font-medium tracking-wider text-rose-600 uppercase">Drift Detected</h3>
              <p className="text-3xl font-bold tracking-tight font-mono tabular-nums text-rose-600 dark:text-rose-400">{isLoading ? '—' : driftCount}</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-amber-50/80 to-white dark:bg-none dark:bg-[#111827] border border-amber-100 dark:border-amber-500/30 border-t-4 border-t-amber-500 shadow-sm shadow-amber-100/30 rounded-xl p-5 flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-amber-200/40">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="text-xs font-medium tracking-wider text-amber-600 uppercase">Unresolved Alerts</h3>
              <p className="text-3xl font-bold tracking-tight font-mono tabular-nums text-amber-600 dark:text-amber-400">{isLoading ? '—' : unresolvedAlerts.length}</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 shadow-sm shadow-slate-100/50 rounded-xl overflow-hidden dark:bg-[#111827] dark:border-white/10">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between dark:border-white/10 dark:bg-[#111827] dark:text-slate-100">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Monitored Endpoints Table</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {filteredEndpoints.length} endpoint{filteredEndpoints.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={refreshDashboard}
              disabled={isLoading}
              className="px-3 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100 text-slate-700 disabled:opacity-50 transition dark:border-white/10 dark:hover:bg-white/[0.03] dark:text-slate-300"
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto p-4">
          {isLoading ? (
            <div className="p-8 text-center text-slate-500 text-sm dark:text-slate-400 dark:bg-[#111827] rounded-xl border border-slate-100">
              Loading monitored endpoints...
            </div>
          ) : filteredEndpoints.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm dark:text-slate-400 dark:bg-[#111827] rounded-xl border border-slate-100">
              {endpoints.length === 0
                ? 'No endpoints registered yet. Click "Add API Endpoint" to get started.'
                : 'No endpoints found matching your search.'}
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 dark:bg-white/[0.02] dark:text-slate-400 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Method</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Endpoint URL</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Schema Status</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Interval</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Last Checked</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500 text-right">Actions</th>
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
      <div className="bg-white border border-slate-200/80 shadow-sm shadow-slate-100/50 rounded-xl overflow-hidden dark:bg-[#111827] dark:border-white/10">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between dark:border-white/10 dark:bg-[#111827] dark:text-slate-100">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Drift Alerts</h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {alerts.length} alert{alerts.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto p-4">
          {isLoading ? (
            <div className="p-6 text-center text-slate-500 text-sm dark:text-slate-400 dark:bg-[#111827] rounded-xl border border-slate-100">Loading alerts...</div>
          ) : alerts.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm dark:text-slate-400 dark:bg-[#111827] rounded-xl border border-slate-100">No drift alerts recorded.</div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 dark:bg-white/[0.02] dark:text-slate-400 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Endpoint</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Breaking Changes</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Detected At</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Email</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold tracking-wider uppercase text-slate-500 text-right">Action</th>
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
