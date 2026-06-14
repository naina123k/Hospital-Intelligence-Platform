import React from 'react';
import { Activity, Cpu, Server, Database, CheckCircle, RefreshCw } from 'lucide-react';

export function SystemMonitoring() {
  const metrics = [
    { name: 'API Latency rate', value: '142ms', status: 'Optimal', icon: Activity, color: 'text-emerald-500 bg-emerald-50' },
    { name: 'App CPU load', value: '18.4%', status: 'Normal', icon: Cpu, color: 'text-cyan-500 bg-cyan-50' },
    { name: 'Redis Cache hitrate', value: '94.2%', status: 'Excellent', icon: Server, color: 'text-indigo-500 bg-indigo-50' },
    { name: 'Active DB Pools', value: '4 / 20', status: 'Secure', icon: Database, color: 'text-emerald-500 bg-emerald-50' }
  ];

  return (
    <div className="bg-[#fdfffe] rounded-xl border border-slate-200/80 shadow-sm p-6">
      <div className="border-b border-slate-100 pb-4 mb-6">
        <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-500 animate-pulse" />
          Prometheus & Grafana Systems Telemetry
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">Real-time Docker container performance diagnostics and persistent backend database pools</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m, idx) => (
          <div key={idx} className="border border-slate-200 rounded-xl p-4 flex items-center gap-4 hover:border-slate-300 transition-all">
            <div className={`p-2.5 rounded-lg ${m.color} shrink-0`}>
              <m.icon className="w-5 h-5" />
            </div>

            <div className="grow">
              <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider block">{m.name}</span>
              <span className="text-xl font-extrabold text-slate-800 font-mono block mt-0.5">{m.value}</span>
              <span className="text-[10.5px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full inline-block mt-1 uppercase">
                {m.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 bg-slate-50 border border-slate-200/50 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="text-xs text-slate-500">
          <span className="font-bold text-slate-700 block mb-0.5">Continuous Prometheus Scrapes active</span>
          Database target instances polled every <span className="font-semibold text-slate-700">15 seconds</span> on internal path <code className="bg-slate-200/80 px-1 py-0.2 rounded text-[11px]">/api/health</code>.
        </div>

        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          Pinging internal nodes...
        </span>
      </div>
    </div>
  );
}
