import React, { useState } from 'react';
import { 
  Workflow, Sparkles, Send, RefreshCw, Layers, CheckCircle2, 
  ChevronRight, HelpCircle, Shield, FileText, Activity, AlertCircle,
  Database, Pill, Receipt, Clock, UserCheck, Terminal, Copy, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const PRESET_SCENARIOS = [
  {
    title: "Cardiorespiratory Angina",
    text: "Arthur Dent, age 42. Complains of sudden squeezing chest pain radiating to left arm with shivers and mild shortness of breath."
  },
  {
    title: "Acute Gastric Distress",
    text: "Tricia McMillan, age 29. Experiencing sharp epigastric stomach burn and wave-like cramps after ingestion of suspect foreign dietary spices."
  },
  {
    title: "Pediatric Febrile Shivers",
    text: "Ford Prefect, age 38. High fever of 102.8°F, painful body joints, dry cough, and shivering since waking up this morning."
  }
];

export function MultiAgentWorkflow({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  const [patientInput, setPatientInput] = useState(PRESET_SCENARIOS[0].text);
  const [isProcessing, setIsProcessing] = useState(false);
  const [workflowResult, setWorkflowResult] = useState<any | null>(null);
  const [selectedCheckpointIndex, setSelectedCheckpointIndex] = useState<number>(0);
  const [copiedMemory, setCopiedMemory] = useState(false);

  const handleRunWorkflow = async (customInput?: string) => {
    const inputToUse = customInput || patientInput;
    if (!inputToUse.trim()) return;

    setIsProcessing(true);
    onLogAction("multi_agent_langgraph_triggered", "SUCCESS", `Initiated Multi-Agent LangGraph consultation trace.`);

    try {
      const response = await fetch('/api/multi-agent-workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientInput: inputToUse })
      });

      if (!response.ok) {
        throw new Error('Multi-Agent Router did not respond successfully');
      }

      const data = await response.json();
      setWorkflowResult(data);
      setSelectedCheckpointIndex(0); // View reception first by default

      onLogAction(
        "multi_agent_langgraph_complete", 
        "SUCCESS", 
        `Pipeline orchestrated successfully: ${data.finalState?.patientName} (${data.finalState?.urgency} priority).`
      );
    } catch (err: any) {
      console.error("Multi-Agent Workflow execution error: ", err);
      // Fallback
      onLogAction("multi_agent_langgraph_failed", "FAILED", "Workflow compiled utilizing offline simulation channels.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyMemory = (obj: any) => {
    navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
    setCopiedMemory(true);
    setTimeout(() => setCopiedMemory(false), 2000);
  };

  const activeCheckpoint = workflowResult?.checkpoints?.[selectedCheckpointIndex];
  const activeState = activeCheckpoint?.state || workflowResult?.finalState;

  return (
    <div id="multi-agent-workflow-workspace" className="bg-[#fdfffe] rounded-2xl border border-slate-200/80 shadow-md p-6 space-y-6">
      
      {/* Header section with brand info */}
      <div className="border-b border-slate-150 pb-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-indigo-500 to-violet-600 text-white p-2.5 rounded-xl shadow-md flex items-center justify-center">
              <Workflow className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                LangGraph Multi-Agent Hospital Workflow
              </h1>
              <p className="text-[11px] text-slate-500">
                A sequential, state-checkpointed LangGraph workspace modeling cooperative medical operations.
              </p>
            </div>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-2.5 py-1 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <Shield className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            <span>State: Thread Sandboxed</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left column: Controls and Preset selection */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-4.5 space-y-4">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Conversational Intake Text
            </span>
            
            <textarea
              id="patient-intake-workflow-textarea"
              rows={4}
              className="w-full bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 rounded-xl p-3 text-xs text-slate-700 focus:outline-none transition-all shadow-inner placeholder:text-slate-400 font-medium resize-none leading-relaxed"
              value={patientInput}
              placeholder="Describe the clinical symptoms and patient details..."
              onChange={(e) => setPatientInput(e.target.value)}
            />

            <button
              id="trigger-workflow-orchestration"
              onClick={() => handleRunWorkflow()}
              disabled={isProcessing || !patientInput.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white p-3 rounded-xl transition-all shadow-md hover:shadow-indigo-100 flex items-center justify-center gap-2 text-xs font-bold font-semibold cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Compiling LangGraph Steps...</span>
                </>
              ) : (
                <>
                  <Workflow className="w-4 h-4" />
                  <span>Run Multi-Agent Pipeline</span>
                </>
              )}
            </button>

            {/* Presets */}
            <div className="space-y-2 pt-2">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <HelpCircle className="w-3 h-3 text-slate-400" />
                Select Clinical Scenarios
              </span>
              <div className="grid grid-cols-1 gap-2">
                {PRESET_SCENARIOS.map((scenario, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setPatientInput(scenario.text);
                      handleRunWorkflow(scenario.text);
                    }}
                    className="text-left text-xs bg-white hover:bg-slate-100 border border-slate-200/50 hover:border-slate-300/80 p-2.5 rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    <strong className="text-[10.5px] text-slate-700 block font-bold">{scenario.title}</strong>
                    <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1 italic">{scenario.text}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Theoretical system architecture of LangGraph */}
          <div className="bg-slate-50/30 border border-slate-200/60 rounded-xl p-4.5 space-y-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Database className="w-4 h-4 text-indigo-500" />
              Orchestrator: LangGraph State Schema
            </span>
            <div className="text-[11px] text-slate-600 leading-relaxed space-y-2 font-medium">
              <p>
                In a real <strong>LangGraph</strong> architecture, agents communicate via a shared 
                <strong>State Channel</strong> dictionary. State behaves as a centralized volatile memory ledger 
                where individual nodes can read, mutate, and check-out key-value fields.
              </p>
              <div className="p-2.5 bg-white border border-slate-200/60 rounded-lg font-mono text-[9.5px] text-slate-500 space-y-1">
                <div><span className="text-indigo-600">State</span>{" {"}</div>
                <div className="pl-3">patientName: <span className="text-emerald-700">string</span>;</div>
                <div className="pl-3">diagnosis: <span className="text-emerald-700">string</span>;</div>
                <div className="pl-3">prescription: <span className="text-emerald-700">string</span>;</div>
                <div className="pl-3">billing: <span className="text-emerald-700">number</span>;</div>
                <div>{"}"}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Workflow visualizer, trace & Memory explorer */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          
          <AnimatePresence mode="wait">
            {!workflowResult ? (
              <motion.div 
                key="empty-flow"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex-grow min-h-[420px] border border-dashed border-slate-200 bg-slate-50/10 rounded-2xl flex flex-col justify-center items-center text-center p-8 space-y-3"
              >
                <div className="bg-slate-100 text-slate-400 p-4 rounded-full">
                  <Workflow className="w-9 h-9" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-tight">Workflow Simulation Standby</h3>
                  <p className="text-[11px] text-slate-400 max-w-sm mt-1 leading-relaxed">
                    Trigger a patient clinical scenario to execute the LangGraph multi-agent diagnostic chain.
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="workflow-active"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                
                {/* DAG Pipeline Graph Visualizer */}
                <div className="border border-slate-200 rounded-xl p-4.5 bg-slate-50/40 relative">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-4">
                    <Activity className="w-4 h-4 text-indigo-500" />
                    LIVE LANGGRAPH PIPELINE NODE ACTIVATION State
                  </span>

                  {/* Horizontal sequential flow visualization */}
                  <div className="grid grid-cols-5 gap-1.5 relative z-10">
                    {[
                      { key: "reception", icon: UserCheck, color: "from-indigo-500 to-indigo-600", label: "Reception" },
                      { key: "doctor", icon: Activity, color: "from-blue-500 to-blue-600", label: "Physician" },
                      { key: "pharmacy", icon: Pill, color: "from-emerald-500 to-emerald-600", label: "Pharmacy" },
                      { key: "billing", icon: Receipt, color: "from-amber-500 to-amber-600", label: "Billing" },
                      { key: "reminder", icon: Clock, color: "from-violet-500 to-violet-600", label: "Recall" }
                    ].map((step, idx) => {
                      const StepIcon = step.icon;
                      const isCompleted = workflowResult.checkpoints.some((cp: any) => cp.node === step.key);
                      const isSelected = workflowResult.checkpoints[selectedCheckpointIndex]?.node === step.key;

                      return (
                        <div key={step.key} className="flex flex-col items-center">
                          <button
                            onClick={() => {
                              const targetIdx = workflowResult.checkpoints.findIndex((cp: any) => cp.node === step.key);
                              if (targetIdx !== -1) setSelectedCheckpointIndex(targetIdx);
                            }}
                            className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-md relative cursor-pointer ${
                              isSelected
                                ? 'ring-4 ring-indigo-100 border-2 border-indigo-600 text-white bg-indigo-600'
                                : isCompleted
                                ? 'bg-gradient-to-tr ' + step.color + ' text-white hover:scale-105'
                                : 'bg-slate-200 text-slate-400 border border-slate-300'
                            }`}
                          >
                            <StepIcon className="w-5 h-5" />
                            {isCompleted && !isSelected && (
                              <span className="absolute -top-1 -right-1 bg-white text-emerald-600 border border-emerald-100 rounded-full p-0.2">
                                <CheckCircle2 className="w-3 h-3 fill-emerald-100 text-emerald-600" />
                              </span>
                            )}
                          </button>
                          <span className={`text-[10px] font-bold mt-2 truncate max-w-full ${
                            isSelected ? "text-indigo-600" : isCompleted ? "text-slate-700" : "text-slate-400"
                          }`}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Flow pipeline connectivity line */}
                  <div className="absolute top-[48px] left-[10%] right-[10%] h-[2px] bg-slate-200 z-0" />
                </div>

                {/* Grid Split Content: Active Checkpoint Details & Shared Channel State Monitor */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  
                  {/* Left sub-column: Selected Agent Checkpoint Trace & Thoughts */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="bg-[#fdfffe] border border-slate-200 rounded-xl p-4.5 shadow-sm space-y-3.5">
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-indigo-50 pb-2">
                        <span className="flex items-center gap-1">
                          <Terminal className="w-3.5 h-3.5 text-indigo-500" />
                          Node Agent Action
                        </span>
                        <span className="text-indigo-600">
                          {selectedCheckpointIndex + 1} of {workflowResult.checkpoints.length}
                        </span>
                      </div>

                      {activeCheckpoint && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2.5">
                            <div className="bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white p-2 rounded-xl text-xs font-extrabold shadow-sm">
                              {activeCheckpoint.agent.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="text-xs font-extrabold text-slate-800">{activeCheckpoint.agent}</h4>
                              <p className="text-[9.5px] text-slate-400 font-mono">{activeCheckpoint.timestamp}</p>
                            </div>
                          </div>

                          <div className="bg-slate-50 border border-slate-150 p-3 rounded-lg text-[11px] leading-relaxed text-slate-600 font-medium">
                            {workflowResult.trace[selectedCheckpointIndex]?.details}
                          </div>

                          {/* Specific agent outputs */}
                          {activeCheckpoint.node === 'reception' && (
                            <div className="space-y-2 text-[11px]">
                              <p className="font-bold text-slate-700">Admission Greeting:</p>
                              <div className="p-2 border rounded-lg bg-indigo-50/20 text-indigo-900 border-indigo-100 font-medium italic leading-relaxed">
                                "{activeState.receptionNotes}"
                              </div>
                            </div>
                          )}

                          {activeCheckpoint.node === 'doctor' && (
                            <div className="space-y-2 text-[11px]">
                              <p className="font-bold text-slate-700">Physician Diagnosis Notes:</p>
                              <p className="text-slate-600 leading-relaxed font-semibold italic">{activeState.clinicalExplanation}</p>
                              <div className="grid grid-cols-1 gap-1.5 pt-1">
                                {activeState.recommendedTests?.map((test: string, i: number) => (
                                  <span key={i} className="inline-block bg-slate-100 text-slate-600 px-2 py-1 rounded text-[9.5px] font-bold">
                                    ✓ Requires Diagnostics: {test}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {activeCheckpoint.node === 'pharmacy' && (
                            <div className="space-y-2 text-[11px]">
                              <p className="font-bold text-slate-700">Safety & Contraindication Remarks:</p>
                              <p className="text-slate-600 leading-relaxed italic bg-emerald-50/30 border border-emerald-100/60 p-2.5 rounded-lg">
                                {activeState.pharmacyNotes}
                              </p>
                              <div className="flex gap-2">
                                <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded text-[9px] font-bold uppercase">
                                  Safety Double-checked
                                </span>
                              </div>
                            </div>
                          )}

                          {activeCheckpoint.node === 'billing' && (
                            <div className="space-y-2 text-[11px]">
                              <p className="font-bold text-slate-700 font-sans">Itemized Medical Bill Lines:</p>
                              <div className="space-y-1 bg-amber-50/10 border border-amber-100/60 p-2 rounded-lg text-[10.5px]">
                                {activeState.billingItemization?.map((line: string, i: number) => (
                                  <div key={i} className="flex justify-between font-mono font-medium text-slate-600">
                                    <span>{line.split(':')[0]}</span>
                                    <span className="font-bold text-[#b45309]">{line.split(':')[1]?.trim() || ""}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {activeCheckpoint.node === 'reminder' && (
                            <div className="space-y-2 text-[11px]">
                              <p className="font-bold text-slate-700 font-sans">Outpatient Follow-up SMS Prompt:</p>
                              <div className="p-2 border rounded-lg bg-violet-50/20 text-violet-900 border-violet-100 font-medium italic leading-relaxed">
                                "{activeState.reminderMessage}"
                              </div>
                              <p className="text-[10px] text-slate-400 font-bold">
                                Recall frequency targeted inside calendaring databases: <strong>{activeState.recallInterval}</strong>
                              </p>
                            </div>
                          )}

                        </div>
                      )}

                      {/* Navigation buttons to explore checkpoints */}
                      <div className="flex justify-between items-center pt-2 gap-2">
                        <button
                          disabled={selectedCheckpointIndex === 0}
                          onClick={() => setSelectedCheckpointIndex(prev => prev - 1)}
                          className="px-2.5 py-1.5 text-[10px] font-bold bg-white text-slate-600 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                        >
                          ◄ Previous Node
                        </button>
                        <button
                          disabled={selectedCheckpointIndex === workflowResult.checkpoints.length - 1}
                          onClick={() => setSelectedCheckpointIndex(prev => prev + 1)}
                          className="px-2.5 py-1.5 text-[10px] font-bold bg-indigo-600 text-white disabled:opacity-40 hover:bg-indigo-700 rounded-lg cursor-pointer"
                        >
                          Next Node ►
                        </button>
                      </div>

                    </div>
                  </div>

                  {/* Right sub-column: Shared Channels State Monitor */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="bg-slate-900 border border-slate-950 text-indigo-200 p-4.5 rounded-xl text-[11px] font-mono relative overflow-hidden shadow-lg h-full">
                      
                      {/* Copy checkpoint snapshot state */}
                      <button 
                        onClick={() => handleCopyMemory(activeState)}
                        className="absolute right-3.5 top-3.5 bg-slate-800/80 text-indigo-300 hover:text-white p-1.5 rounded border border-slate-700/60 cursor-pointer transition-all flex items-center justify-center"
                        title="Copy State Memory Snapshot"
                      >
                        {copiedMemory ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>

                      <div className="text-[9.5px] font-bold text-slate-450 uppercase tracking-widest mb-4 flex items-center gap-1.5 font-sans border-b border-slate-800 pb-2">
                        <Database className="w-4 h-4 text-indigo-400" />
                        <div>
                          <span className="text-slate-400">Agent Memory Channel: </span>
                          <span className="text-[#a5b4fc] bg-indigo-950 px-1.5 py-0.5 rounded border border-indigo-900 font-bold font-mono">
                            state_{activeCheckpoint?.node || "final"}
                          </span>
                        </div>
                      </div>

                      {/* State Fields listed cleanly */}
                      <div className="space-y-2.5 pr-2 select-all font-mono max-h-[310px] overflow-y-auto leading-relaxed text-indigo-100">
                        <div>
                          <span className="text-slate-450">patientName:</span> <span className="text-white">"{activeState?.patientName}"</span>
                        </div>
                        <div>
                          <span className="text-slate-450">age:</span> <span className="text-[#f472b6] font-bold">{activeState?.age}</span>
                        </div>
                        <div>
                          <span className="text-slate-450">urgency:</span> <span className="text-[#fb923c] font-bold">"{activeState?.urgency}"</span>
                        </div>
                        <div>
                          <span className="text-slate-450">diagnosis:</span> <span className="text-[#f472b6]">"{activeState?.diagnosis || "Pending..."}"</span>
                        </div>
                        <div>
                          <span className="text-slate-450">prescriptionName:</span> <span className="text-[#34d399]">"{activeState?.prescriptionName || "Pending..."}"</span>
                        </div>
                        <div>
                          <span className="text-slate-450">contraindicationsChecked:</span> <span className="text-[#38bdf8] font-bold">{String(activeState?.contraindicationsChecked)}</span>
                        </div>
                        <div>
                          <span className="text-slate-450">pharmacyStatus:</span> <span className="text-[#a7f3d0] font-bold">"{activeState?.pharmacyStatus || "PENDING"}"</span>
                        </div>
                        <div>
                          <span className="text-slate-450">totalCost:</span> <span className="text-[#fbbf24] font-bold">${activeState?.totalCost || 0}</span>
                        </div>
                        <div>
                          <span className="text-slate-450">recallInterval:</span> <span className="text-white">"{activeState?.recallInterval || "Pending..."}"</span>
                        </div>
                      </div>

                    </div>
                  </div>

                </div>

              </motion.div>
            )}
          </AnimatePresence>

          {/* Prompt warning of simulated runtime pipeline */}
          <div className="bg-indigo-50/20 border border-indigo-100 rounded-xl p-4 flex gap-3 text-xs leading-relaxed text-indigo-700">
            <AlertCircle className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold uppercase tracking-tight text-indigo-900 block mb-0.5">LangGraph State Machine Architecture</span>
              Every single node execution writes directly to the shared State and takes safe checkpoints. This satisfies multi-agent collaboration with persistent Agent Memory, safety validation parameters, and live telemetry outputs.
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
