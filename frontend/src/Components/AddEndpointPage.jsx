import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createEndpoint } from '../api';

const INTERVAL_SECONDS = {
  '30s': 30,
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
};

export default function AddEndpointPage() {
  const navigate = useNavigate();
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('');
  const [headers, setHeaders] = useState([{ key: '', value: '' }]);
  const [body, setBody] = useState('');
  const [interval, setInterval] = useState('30s');
  const [alertEmail, setAlertEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const addHeader = () => {
    setHeaders([...headers, { key: '', value: '' }]);
  };

  const removeHeader = (index) => {
    setHeaders(headers.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const headerMap = {};
    for (const h of headers) {
      const k = h.key.trim();
      if (k) {
        headerMap[k] = h.value;
      }
    }

    const payload = {
      url: url.trim(),
      httpMethod: method,
      headersJson: Object.keys(headerMap).length > 0 ? JSON.stringify(headerMap) : null,
      requestBody: body.trim() ? body : null,
      pollingIntervalSeconds: INTERVAL_SECONDS[interval] ?? 30,
      alertEmail: alertEmail.trim(),
    };

    try {
      const created = await createEndpoint(payload);
      navigate(created?.endpointId ? `/endpoints/${created.endpointId}` : '/');
    } catch (err) {
      setError(err.message || 'Failed to register endpoint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D16] dark:bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_60%)] text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-[1800px] mx-auto px-6 lg:px-8 pt-6 pb-10 space-y-6">
        <div className="bg-white border border-slate-200/80 rounded-lg shadow-sm overflow-hidden dark:bg-[#111827]/90 dark:border-white/10 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)]">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between dark:border-white/10 dark:bg-[#111827]/50">
            <div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Register New API Endpoint</h1>
            </div>
            <Link to="/" className="text-sm text-indigo-600 hover:text-indigo-700 underline hover:no-underline dark:text-indigo-400 dark:hover:text-indigo-300">
              ← Back to Dashboard
            </Link>
          </div>
          <div className="p-6">
            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm dark:bg-rose-900/20 dark:border-rose-500/30 dark:text-rose-400">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">HTTP Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:focus:ring-indigo-500/30"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                    <option value="HEAD">HEAD</option>
                  </select>
                </div>
                <div className="md:col-span-9">
                  <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">Endpoint URL</label>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://api.example.com/v1/users"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <button
                    type="button"
                    onClick={addHeader}
                    className="text-xs px-2 py-1 border border-slate-300 rounded hover:bg-slate-100 text-slate-700 transition dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.03]"
                  >
                    + Add Header
                  </button>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Optional headers like Authorization or x-api-key</span>
                </div>
                <div className="space-y-2">
                  {headers.map((h, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        value={h.key}
                        onChange={(e) => {
                          const next = [...headers];
                          next[i].key = e.target.value;
                          setHeaders(next);
                        }}
                        placeholder="Key"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
                      />
                      <input
                        type="text"
                        value={h.value}
                        onChange={(e) => {
                          const next = [...headers];
                          next[i].value = e.target.value;
                          setHeaders(next);
                        }}
                        placeholder="Value"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
                      />
                      <button
                        type="button"
                        onClick={() => removeHeader(i)}
                        className="px-2 py-2 text-slate-400 hover:text-red-600 hover:bg-red-50 transition dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-rose-900/20"
                        aria-label="Remove header"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">Request Body (Optional)</label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder='{"key": "value"}'
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
                />
                <p className="text-xs text-slate-500 mt-1">For POST/PUT requests</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">Polling Interval</label>
                  <select
                    value={interval}
                    onChange={(e) => setInterval(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:focus:ring-indigo-500/30"
                  >
                    <option value="30s">30s</option>
                    <option value="1m">1m</option>
                    <option value="5m">5m</option>
                    <option value="15m">15m</option>
                    <option value="1h">1h</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">Alert Email</label>
                  <input
                    type="email"
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="dev@company.com"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                <Link
                  to="/"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-200 transition dark:text-slate-400 dark:hover:bg-white/[0.05]"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 shadow-sm shadow-indigo-500/30 transition dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  {submitting ? 'Saving...' : 'Save Endpoint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}