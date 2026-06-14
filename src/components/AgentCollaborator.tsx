import React, { useState } from 'react';
import { UserCheck, Sparkles, Send, RefreshCw, Layers, CheckCircle2, ChevronRight, Share2, Award } from 'lucide-react';
import { KNOWLEDGE_GRAPH_NODES } from '../data';

const CONCURRENT_AGENTS = [
  { id: 'diag', name: 'Clinical Core Diagnostician', role: 'Symptoms & Etiology', color: 'text-indigo-600 bg-indigo-50 border-indigo-150' },
  { id: 'pharma', name: 'Pharmacology Safety Officer', role: 'Dose Cross-Referencing', color: 'text-emerald-600 bg-emerald-50 border-emerald-150' },
  { id: 'alloc', name: 'ICU Allocator Agent', role: 'Facility Resource Optimization', color: 'text-cyan-600 bg-cyan-50 border-cyan-150' }
];

export function AgentCollaborator({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  const [activeTab, setActiveTab] = useState<'agents' | 'graph'>('agents');
  const [patientScenario, setPatientScenario] = useState('Arthur Dent: chest oppression with sudden Lisinopril cessation');
  const [orchestrating, setOrchestrating] = useState(false);
  const [agentLogs, setAgentLogs] = useState<any[]>([]);

  const handleStartOrchestration = () => {
    setOrchestrating(true);
    setAgentLogs([]);
    onLogAction("multi_agent_consensus_triggered", "SUCCESS", `Starting multi-agent consultation cycle for context: "${patientScenario}"`);

    // Simulate Agent 1
    setTimeout(() => {
      setAgentLogs(prev => [...prev, {
        sender: 'Clinical Diagnostician',
        avatar: '🏥',
        message: 'Clinical profile correlates with high risk acute myocardial pressure. Suggesting secondary EKG checks and rule-out serial troponins.',
        timestamp: '10:04 AM'
      }]);
    }, 600);

    // Simulate Agent 2
    setTimeout(() => {
      setAgentLogs(prev => [...prev, {
        sender: 'Pharmacology Officer',
        avatar: '💊',
        message: 'No active cardiovascular drug-drug counterindications detected. Recommending restarting Lisinopril PO stat post IV BP normalization.',
        timestamp: '10:04 AM'
      }]);
    }, 1200);

    // Simulate Agent 3
    setTimeout(() => {
      setAgentLogs(prev => [...prev, {
        sender: 'ICU Allocator Agent',
        avatar: '🛏️',
        message: 'Emergency ICU bed allocation verified on Suite 4-A. Bed status transitioned to RESERVED.',
        timestamp: '10:05 AM'
      }]);
      setOrchestrating(false);
      onLogAction("multi_agent_consensus_complete", "SUCCESS", "Consensus contract signed by all 3 medical agents.");
    }, 1800);
  };

  return (
    <div className="bg-[#fdfffe] rounded-xl border border-slate-200/80 shadow-sm p-6">
      {/* Top section with tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-500 animate-pulse" />
            Agentic Workspace & Medical Knowledge Graph
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Hierarchical clinical agents, multi-agent LLM consensus, and semantic relationship visualizations</p>
        </div>

        <div className="flex border border-slate-200 rounded-lg p-1 bg-slate-50">
          <button
            onClick={() => setActiveTab('agents')}
            className={`px-3.5 py-1 text-xs font-bold rounded-md transition-all ${
              activeTab === 'agents' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            Consensus Agents
          </button>
          <button
            onClick={() => setActiveTab('graph')}
            className={`px-3.5 py-1 text-xs font-bold rounded-md transition-all ${
              activeTab === 'graph' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            Knowledge Graph
          </button>
        </div>
      </div>

      {activeTab === 'agents' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Agent Settings Left */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Describe Patient Clinical Case</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="bg-white border border-slate-200 focus:border-indigo-500 rounded-lg p-2.5 px-3 text-xs text-slate-700 grow focus:outline-none"
                  value={patientScenario}
                  onChange={(e) => setPatientScenario(e.target.value)}
                />
                <button
                  disabled={orchestrating}
                  onClick={handleStartOrchestration}
                  className="bg-slate-900 border border-slate-950 text-white rounded-lg px-4 text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:bg-slate-850"
                >
                  {orchestrating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Orchestrate
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* List Active agents */}
            <div className="flex flex-col gap-2.5 mt-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cooperating Specialist Clinical Agents</span>
              
              <div className="flex flex-col gap-2">
                {CONCURRENT_AGENTS.map((ag) => (
                  <div key={ag.id} className="border border-slate-200/80 rounded-xl p-3.5 flex items-center justify-between bg-slate-50/20">
                    <div>
                      <h4 className="text-xs font-bold text-slate-700">{ag.name}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">{ag.role}</p>
                    </div>
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                      ACTIVE STANDBY
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Consultation Stream Right */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            {agentLogs.length === 0 ? (
              <div className="h-full min-h-[300px] border border-dashed border-slate-200 bg-slate-50/20 rounded-xl flex flex-col justify-center items-center text-center p-6">
                <UserCheck className="w-10 h-10 text-slate-300 mb-2" />
                <h3 className="text-sm font-semibold text-slate-700">Multi-Agent Consultation Feed</h3>
                <p className="text-xs text-slate-400 max-w-sm mt-1">Initialize orchestration to view reciprocal real-time communications, diagnosis validation blocks, and bed allocations.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center bg-indigo-50 border border-indigo-100 rounded-lg px-3.5 py-1.5 text-xs text-indigo-700 font-semibold shadow-sm">
                  <span className="flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-indigo-500" />
                    Multi-Agent Consensus Signed off
                  </span>
                  <span className="text-[10.5px]">ALL CLEAR</span>
                </div>

                <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                  {agentLogs.map((log, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 flex gap-3.5 items-start">
                      <div className="bg-white rounded-lg border border-slate-200/50 shadow-sm p-1.5 text-lg shrink-0 w-9 h-9 flex items-center justify-center">
                        {log.avatar}
                      </div>

                      <div className="text-xs grow">
                        <div className="flex justify-between items-center font-bold text-slate-700">
                          <span>{log.sender}</span>
                          <span className="text-[10px] font-medium text-slate-400 font-mono">{log.timestamp}</span>
                        </div>
                        <p className="text-slate-600 mt-1 leading-relaxed">{log.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Knowledge Graph panel visualization */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* SVG Vector Display */}
          <div className="md:col-span-8 bg-slate-900 border border-slate-950 rounded-xl p-5 min-h-[300px] flex justify-center items-center relative overflow-hidden">
            <div className="absolute top-3 left-3 flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-800/80 p-1.5 px-3 rounded-md">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Diagnostic Semantic Canvas</span>
            </div>

            {/* Vector graph visual */}
            <svg viewBox="0 0 400 240" className="w-full max-w-[360px] h-auto drop-shadow-lg">
              {/* Relationship paths */}
              <line x1="200" y1="120" x2="100" y2="60" stroke="#4f46e5" strokeWidth="1.5" strokeDasharray="3,3" />
              <line x1="200" y1="120" x2="300" y2="60" stroke="#10b981" strokeWidth="1.5" />
              <line x1="200" y1="120" x2="200" y2="190" stroke="#06b6d4" strokeWidth="1.5" />
              
              {/* Nodes */}
              {/* Main Node */}
              <circle cx="200" cy="120" r="22" fill="#312e81" stroke="#4f36e5" strokeWidth="2" className="cursor-pointer hover:stroke-indigo-300" />
              <text x="200" y="125" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">Patient</text>

              {/* Patient details indicators */}
              <circle cx="100" cy="60" r="16" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1.5" />
              <text x="100" y="63" textAnchor="middle" fill="#a5b4fc" fontSize="8" fontWeight="bold">Sepsis</text>

              <circle cx="300" cy="60" r="16" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
              <text x="300" y="63" textAnchor="middle" fill="#a7f3d0" fontSize="8" fontWeight="bold">Lisinopril</text>

              <circle cx="200" cy="190" r="16" fill="#164e63" stroke="#06b6d4" strokeWidth="1.5" />
              <text x="200" y="193" textAnchor="middle" fill="#cffafe" fontSize="8" fontWeight="bold">BP peak</text>
            </svg>
          </div>

          {/* Graph details listing */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Semantic Triples</span>
            
            <div className="flex flex-col gap-2">
              {K_TRIPLES.map((t, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-slate-700">
                    <span className="text-indigo-600 font-mono">{t.s}</span>
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                    <span className="text-slate-500 font-normal italic">{t.p}</span>
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                    <span className="text-emerald-600 font-mono">{t.o}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const K_TRIPLES = [
  { s: "Arthur Dent", p: "exhibits_symptom", o: "Hypertensive Crisis" },
  { s: "Hypertensive Crisis", p: "has_etiology", o: "Medication Withdrawal" },
  { s: "Arthur Dent", p: "prescribed", o: "Lisinopril PO" }
];
