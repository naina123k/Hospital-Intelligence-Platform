import React, { useState } from 'react';
import { Shield, Key, Eye, UserX, FileText, CheckCircle2, ShieldCheck, Trash2, ShieldAlert } from 'lucide-react';

const INITIAL_PERMISSIONS_MATRIX = [
  { role: "DOCTOR", desc: "Consult diagnosis summaries and prescribe medication", read: true, write: true, dispense: true, audit: false },
  { role: "NURSE", desc: "Monitor vitals telemetry, manage bed occupancy maps", read: true, write: true, dispense: false, audit: false },
  { role: "ADMINISTRATOR", desc: "Configure database schemas and inspect access logs", read: true, write: true, dispense: true, audit: true }
];

export function RbacSettings({ auditLogs, onClearLogs, onLogAction }: { 
  auditLogs: any[], 
  onClearLogs: () => void,
  onLogAction: (action: string, status: string, details: string) => void 
}) {
  const [matrix, setMatrix] = useState(INITIAL_PERMISSIONS_MATRIX);
  const [activeTab, setActiveTab] = useState<'matrix' | 'audit'>('matrix');

  const togglePermission = (roleName: string, category: 'read' | 'write' | 'dispense' | 'audit') => {
    setMatrix(prev => prev.map(row => {
      if(row.role === roleName) {
        const revised = { ...row, [category]: !row[category] };
        onLogAction("rbac_policy_modified", "SUCCESS", `Toggled policy parameter on [${roleName}] -> ${category.toUpperCase()}: ${revised[category] ? 'ENABLED' : 'DISABLED'}`);
        return revised;
      }
      return row;
    }));
  };

  return (
    <div className="bg-[#fdfffe] rounded-xl border border-slate-200/80 shadow-sm p-6 overflow-hidden">
      {/* Top controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-500" />
            Security & RBAC Auditing Panel
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Enforce HIPAA compliant access parameters, security policies, and continuous audit streams</p>
        </div>

        <div className="flex border border-slate-200 rounded-lg p-1 bg-slate-50 self-end sm:self-auto">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3.5 py-1 text-xs font-bold rounded-md transition-all ${
              activeTab === 'matrix' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            RBAC Access Controls
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3.5 py-1 text-xs font-bold rounded-md transition-all ${
              activeTab === 'audit' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            HIPAA Audit Trails
          </button>
        </div>
      </div>

      {activeTab === 'matrix' ? (
        <div className="flex flex-col gap-5">
          <div className="bg-indigo-50/20 border border-indigo-100/50 rounded-xl p-4 flex gap-3 text-xs leading-relaxed text-indigo-800">
            <ShieldCheck className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">HIPAA Explicit Authorization Rule active</span>
              Modifications logged inside immutable file registries. Disabling core reads instantly denies telemetry pages to specific staff credentials.
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-x-auto text-xs">
            <table className="w-full text-left min-w-[500px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold">
                  <th className="p-3.5 pl-4">ROLE DEFINITION</th>
                  <th className="p-3.5">READ RECORDS</th>
                  <th className="p-3.5">WRITE RECORDS</th>
                  <th className="p-3.5">DISPENSE DRUGS</th>
                  <th className="p-3.5">SYSTEM AUDIT</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr key={row.role} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/20">
                    <td className="p-3.5 pl-4">
                      <strong className="text-slate-800 block">{row.role}</strong>
                      <span className="text-[10px] text-slate-500 font-normal">{row.desc}</span>
                    </td>
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={row.read}
                        onChange={() => togglePermission(row.role, 'read')}
                        className="rounded accent-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer w-4 h-4"
                      />
                    </td>
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={row.write}
                        onChange={() => togglePermission(row.role, 'write')}
                        className="rounded accent-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer w-4 h-4"
                      />
                    </td>
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={row.dispense}
                        onChange={() => togglePermission(row.role, 'dispense')}
                        className="rounded accent-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer w-4 h-4"
                      />
                    </td>
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={row.audit}
                        onChange={() => togglePermission(row.role, 'audit')}
                        className="rounded accent-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer w-4 h-4"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* HIPAA logs list */
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center bg-slate-50 border border-slate-150 rounded-lg px-4 py-2 text-xs">
            <span className="font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-slate-500" />
              Continuous Audit logs ({auditLogs.length} items)
            </span>

            <button
              onClick={onClearLogs}
              className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 bg-white hover:bg-rose-50 border border-rose-200/55 rounded px-2.5 py-1 text-[11px]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear active Stream
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs max-h-[290px] overflow-y-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold tracking-wider">
                  <th className="p-2.5 pl-4">TIMESTAMP</th>
                  <th className="p-2.5">ACTION</th>
                  <th className="p-2.5">STATUS</th>
                  <th className="p-2.5">HOST IP</th>
                  <th className="p-2.5 pr-4 text-right">METADATA DETAILS</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[11px]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50">
                    <td className="p-2.5 pl-4 text-slate-400 whitespace-nowrap">{log.timestamp}</td>
                    <td className="p-2.5">
                      <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-bold uppercase text-[9.5px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-2.5">
                      <span className={`px-1.5 py-0.5 rounded font-bold text-[9.5px] ${
                        log.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-500">{log.ipAddress}</td>
                    <td className="p-2.5 pr-4 text-slate-600 text-right font-sans truncate max-w-[280px]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
