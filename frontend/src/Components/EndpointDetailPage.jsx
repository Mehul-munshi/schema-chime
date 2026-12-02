import { useParams, Link } from 'react-router-dom';

const BASELINE_SCHEMA = {
  type: 'object',
  required: ['orderId', 'currency', 'shippingAddress'],
  properties: {
    orderId: { type: 'STRING' },
    currency: { type: 'STRING' },
    amount: { type: 'NUMBER' },
    shippingAddress: {
      type: 'object',
      required: ['zipCode'],
      properties: {
        zipCode: { type: 'STRING' },
      },
    },
  },
};

const LATEST_PAYLOAD = {
  orderId: 'ord_987654',
  currency: null,
  amount: 149.99,
  shippingAddress: {
    street: '456 Oak Avenue',
    city: 'Shelbyville',
    state: 'KY',
  },
};

const CHECK_HISTORY = [
  { timestamp: '2026-12-02 10:45:12', status: 200, latency: '142ms', result: 'Drift Detected' },
  { timestamp: '2026-12-02 10:30:12', status: 200, latency: '98ms', result: 'Healthy' },
  { timestamp: '2026-12-02 10:15:12', status: 200, latency: '112ms', result: 'Healthy' },
];

export default function EndpointDetailPage() {
  const { id } = useParams();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="ml-[10px] mr-[10px] pt-6 pb-10 space-y-6">
        {/* Endpoint header card */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold text-slate-900">Endpoint Detail</h1>
              <p className="text-sm text-slate-500">Schema drift monitoring for endpoint <span className="font-medium">#{id}</span></p>
            </div>
            <Link to="/" className="text-sm text-indigo-600 hover:text-indigo-700 underline hover:no-underline">
              ← Back to Dashboard
            </Link>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider">Method</p>
              <p className="font-medium text-slate-900">POST</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider">URL</p>
              <p className="font-medium text-slate-900 break-all">/api/orders</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider">Endpoint ID</p>
              <p className="font-medium text-slate-900">{id}</p>
            </div>
            <div className="bg-red-50 rounded-lg p-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" aria-label="Drift detected" />
              <span className="text-xs font-medium text-red-800 uppercase tracking-wide">Drift Detected</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-500/30 transition">
            Accept New Baseline
          </button>
        </div>

        {/* Drift Summary (What Broke) alert card */}
        <div className="bg-white border border-red-100 rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-red-100 bg-red-50 flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-red-700">!</span>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Drift Summary</h3>
              <p className="text-xs text-red-700 mt-1">What Broke — schema mismatches vs. accepted baseline</p>
            </div>
          </div>
          <div className="p-6 space-y-3">
            <ul className="list-disc list-inside space-y-2 text-sm text-slate-700">
              <li>Field 'currency' changed type from STRING to NULL</li>
              <li>Missing required field 'shippingAddress.zipCode'</li>
            </ul>
          </div>
        </div>

        {/* JSON comparison: Expected Baseline Schema vs Latest Response Payload */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Expected Baseline Schema</h3>
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">application/json</span>
            </div>
            <pre className="p-6 overflow-auto font-mono text-xs text-slate-500 bg-slate-50">
              {JSON.stringify(BASELINE_SCHEMA, null, 2)}
            </pre>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Latest Response Payload</h3>
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">application/json</span>
            </div>
            <pre className="p-6 overflow-auto font-mono text-xs text-slate-500 bg-slate-50">
              {JSON.stringify(LATEST_PAYLOAD, null, 2)}
            </pre>
          </div>
        </div>

        {/* Recent Check History table skeleton */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-semibold text-slate-900">Recent Check History</h3>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-600">Timestamp</th>
                  <th className="px-4 py-3 font-medium text-slate-600 text-right">HTTP Status</th>
                  <th className="px-4 py-3 font-medium text-slate-600 text-right">Latency</th>
                  <th className="px-4 py-3 font-medium text-slate-600 text-right">Schema Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {CHECK_HISTORY.map((check) => (
                  <tr key={check.timestamp} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 text-slate-700">{check.timestamp}</td>
                    <td className="px-4 py-3 text-slate-700 text-right">{check.status}</td>
                    <td className="px-4 py-3 text-slate-700 text-right">{check.latency}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${check.result === 'Healthy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {check.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

