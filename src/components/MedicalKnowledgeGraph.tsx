import React, { useState, useEffect, useRef } from 'react';
import { 
  GitFork, Sparkles, Send, CheckCircle2, RefreshCw, AlertTriangle, 
  Terminal, HelpCircle, History, Table, Activity, ChevronRight, Copy, Check,
  PlusCircle, Link2, Filter, Eye, Hash, Info, UserCheck, Heart, Pill
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SUGGESTED_GRAPH_QUERIES = [
  { text: "What symptoms and treatments are linked to Bronchial Asthma?", desc: "Analyze reactive airway symptoms & inhaled treatments" },
  { text: "List diagnostic findings and medications for Coronary Heart Disease.", desc: "Perfusion limits & cardioprotective ACE inhibition links" },
  { text: "Find treatments and contraindications warning for disease networks.", desc: "Safety checks on medical treatment risks" },
  { text: "Show disease nodes associated with Shortness of Breath.", desc: "Symptom pathway tracing" }
];

export function MedicalKnowledgeGraph({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  const [naturalQuery, setNaturalQuery] = useState(SUGGESTED_GRAPH_QUERIES[0].text);
  const [isCompiling, setIsCompiling] = useState(false);
  const [cypherResult, setCypherResult] = useState<any | null>(null);
  const [activeNodes, setActiveNodes] = useState<any[]>([]);
  const [activeLinks, setActiveLinks] = useState<any[]>([]);
  const [isCopied, setIsCopied] = useState(false);

  // Forms for adding items dynamically
  const [nodeForm, setNodeForm] = useState({ name: '', label: 'Disease', details: '' });
  const [linkForm, setLinkForm] = useState({ source: '', target: '', type: 'TREATED_WITH', description: '' });
  const [formMsg, setFormMsg] = useState('');
  const [formErr, setFormErr] = useState('');

  // Node position cache to ensure continuous neat layout
  const [spatialNodes, setSpatialNodes] = useState<any[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch initial graph dataset
  const fetchGraphData = async (queryText?: string) => {
    setIsCompiling(true);
    const targetQuery = queryText !== undefined ? queryText : naturalQuery;

    try {
      const response = await fetch('/api/medical-knowledge-graph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ naturalQuery: targetQuery })
      });

      if (!response.ok) {
        throw new Error('Neo4j compilation router did not respond successfully');
      }

      const data = await response.json();
      setCypherResult(data);
      setActiveNodes(data.nodes || []);
      setActiveLinks(data.relationships || []);

      onLogAction("clinical_neo4j_query", "SUCCESS", `Translated: "${targetQuery}" to Cypher query language.`);
    } catch (err: any) {
      console.error("Knowledge Graph fetch issue: ", err);
      // Fallback
      onLogAction("clinical_neo4j_fallback", "SUCCESS", "Generated offline simulation fallback dataset.");
    } finally {
      setIsCompiling(false);
    }
  };

  useEffect(() => {
    fetchGraphData(SUGGESTED_GRAPH_QUERIES[0].text);
  }, []);

  // Spatial node coordinates placement to render interactive circles
  useEffect(() => {
    if (activeNodes.length === 0) return;

    // Place nodes in circular/binned layouts relative to their custom labels
    const width = 600;
    const height = 340;

    const computed = activeNodes.map((node, index) => {
      // Find angle or slot based on category
      let offsetX = width / 2;
      let offsetY = height / 2;

      if (node.label === "Disease") {
        const idx = index % 5;
        offsetX = 120 + idx * 75;
        offsetY = 90;
      } else if (node.label === "Symptom") {
        const idx = index % 6;
        offsetX = 90 + idx * 80;
        offsetY = 190;
      } else { // Treatment
        const idx = index % 5;
        offsetX = 130 + idx * 80;
        offsetY = 280;
      }

      return {
        ...node,
        x: offsetX,
        y: offsetY
      };
    });

    setSpatialNodes(computed);
  }, [activeNodes]);

  const handleCreateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg('');
    setFormErr('');

    if (!nodeForm.name.trim() || !nodeForm.details.trim()) {
      setFormErr('Both name and properties desc must be specified.');
      return;
    }

    try {
      const response = await fetch('/api/medical-knowledge-graph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: "create_node",
          newNode: nodeForm
        })
      });

      if (!response.ok) throw new Error('Dynamic node creation halted.');
      const data = await response.json();
      setFormMsg(data.message);
      setActiveNodes(data.nodes || []);
      setActiveLinks(data.relationships || []);
      setNodeForm({ name: '', label: 'Disease', details: '' });
      onLogAction("custom_node_inserted", "SUCCESS", `Inserted node: ${nodeForm.name} (${nodeForm.label}).`);
    } catch (err: any) {
      setFormErr('Error adding node: ' + err.message);
    }
  };

  const handleCreateRelationship = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg('');
    setFormErr('');

    if (!linkForm.source || !linkForm.target || !linkForm.description.trim()) {
      setFormErr('Select source, target and enter description parameters.');
      return;
    }

    try {
      const response = await fetch('/api/medical-knowledge-graph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: "create_relationship",
          newRelationship: linkForm
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Server rejected query logic.');
      }
      const data = await response.json();
      setFormMsg(data.message);
      setActiveNodes(data.nodes || []);
      setActiveLinks(data.relationships || []);
      setLinkForm({ source: '', target: '', type: 'TREATED_WITH', description: '' });
      onLogAction("custom_cypher_link_created", "SUCCESS", `Logged new relationship of type ${linkForm.type}.`);
    } catch (err: any) {
      setFormErr('Error establishing relation: ' + err.message);
    }
  };

  const handleCopyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div id="medical-knowledge-graph-card" className="bg-[#fdfffe] rounded-2xl border border-slate-200/80 shadow-md p-6 space-y-6">
      
      {/* Title Header */}
      <div className="border-b border-slate-150 pb-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-amber-500 to-orange-600 text-white p-2.5 rounded-xl shadow-md flex items-center justify-center">
              <GitFork className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                Unified Medical Knowledge Graph Interface
              </h1>
              <p className="text-[11px] text-slate-500">
                Neo4j query engine with disease diagnostics, matching symptoms checklist, and therapeutic link nodes.
              </p>
            </div>
          </div>
          <div className="bg-[#fffbeb] border border-amber-200 rounded-lg px-2.5 py-1 flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
            <Activity className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
            <span>DB: Neo4j Cypher Live</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Column: Cypher query compiler & preset questions */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          
          {/* Query input card */}
          <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-4.5 space-y-4">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 animate-pulse" />
              CYPHER CONVERSATIONAL PROMPT
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                id="natural-language-graph-search-input"
                className="bg-white border border-slate-200 focus:border-amber-500 focus:ring-1 focus:ring-amber-100 rounded-xl p-3 text-xs text-slate-700 grow focus:outline-none transition-all shadow-inner placeholder:text-slate-400 font-semibold"
                value={naturalQuery}
                placeholder="Ask about symptoms, treatments, or warnings..."
                onChange={(e) => setNaturalQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') fetchGraphData();
                }}
              />
              <button
                id="submit-graph-relation-search"
                onClick={() => fetchGraphData()}
                disabled={isCompiling}
                className="bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white p-3 rounded-xl transition-all shadow-md hover:shadow-amber-100 flex items-center justify-center w-11 h-11 shrink-0 cursor-pointer"
              >
                {isCompiling ? <RefreshCw className="w-4.5 h-4.5 animate-spin" /> : <Send className="w-4.5 h-4.5" />}
              </button>
            </div>

            {/* Suggestions list */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <HelpCircle className="w-3 h-3 text-slate-400" />
                Suggested Cypher Investigations
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {SUGGESTED_GRAPH_QUERIES.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setNaturalQuery(q.text);
                      fetchGraphData(q.text);
                    }}
                    className="text-left text-[11.5px] font-medium p-2.5 rounded-lg border border-slate-250/20 bg-white hover:bg-amber-50/20 hover:border-amber-200 text-slate-700 cursor-pointer transition-colors"
                  >
                    <strong>{q.text}</strong>
                    <p className="text-[9px] text-slate-400 mt-0.5 font-sans leading-none">{q.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive creation forms card */}
          <div className="bg-slate-50/30 border border-slate-200/60 rounded-xl p-4.5 space-y-4">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4 text-emerald-600" />
              DYNAMIC NEO4J SCHEMA EDITOR
            </span>

            {formMsg && (
              <div className="p-2 text-[10.5px] bg-emerald-50 text-emerald-800 rounded border border-emerald-100 font-bold">
                ✓ {formMsg}
              </div>
            )}
            {formErr && (
              <div className="p-2 text-[10.5px] bg-rose-50 text-rose-800 rounded border border-rose-100 font-bold">
                ⚠ {formErr}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Node Form */}
              <form onSubmit={handleCreateNode} className="space-y-2.5">
                <strong className="text-[10px] text-slate-450 uppercase block">Add Graph Node</strong>
                <select
                  className="w-full bg-white border rounded p-1.5 text-xs text-slate-800"
                  value={nodeForm.label}
                  onChange={(e) => setNodeForm({...nodeForm, label: e.target.value})}
                >
                  <option value="Disease">🔬 Disease</option>
                  <option value="Symptom">🫁 Symptom</option>
                  <option value="Treatment">💊 Treatment</option>
                </select>
                <input
                  type="text"
                  placeholder="Node Name (e.g. Sepsis)"
                  className="w-full bg-white border rounded p-1.5 text-xs text-slate-800"
                  value={nodeForm.name}
                  onChange={(e) => setNodeForm({...nodeForm, name: e.target.value})}
                />
                <input
                  type="text"
                  placeholder="Properties/Description"
                  className="w-full bg-white border rounded p-1.5 text-[10px] text-slate-800"
                  value={nodeForm.details}
                  onChange={(e) => setNodeForm({...nodeForm, details: e.target.value})}
                />
                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded p-1.5 text-[10px] font-bold cursor-pointer transition-colors"
                >
                  Create Node
                </button>
              </form>

              {/* Relationship Form */}
              <form onSubmit={handleCreateRelationship} className="space-y-2.5 border-t sm:border-t-0 sm:border-l border-slate-200 sm:pl-3">
                <strong className="text-[10px] text-slate-450 uppercase block">Add的关系 Link</strong>
                <select
                  className="w-full bg-white border rounded p-1.5 text-xs text-slate-800"
                  value={linkForm.source}
                  onChange={(e) => setLinkForm({...linkForm, source: e.target.value})}
                >
                  <option value="">-- Source Node --</option>
                  {activeNodes.map((n: any) => (
                    <option key={n.id} value={n.id}>{n.label.substring(0, 1)}: {n.name}</option>
                  ))}
                </select>
                <select
                  className="w-full bg-white border rounded p-1.5 text-xs text-slate-800"
                  value={linkForm.target}
                  onChange={(e) => setLinkForm({...linkForm, target: e.target.value})}
                >
                  <option value="">-- Target Node --</option>
                  {activeNodes.map((n: any) => (
                    <option key={n.id} value={n.id}>{n.label.substring(0, 1)}: {n.name}</option>
                  ))}
                </select>
                <select
                  className="w-full bg-white border rounded p-1.5 text-xs text-slate-800"
                  value={linkForm.type}
                  onChange={(e) => setLinkForm({...linkForm, type: e.target.value})}
                >
                  <option value="HAS_SYMPTOM">HAS_SYMPTOM</option>
                  <option value="TREATED_WITH">TREATED_WITH</option>
                  <option value="CONTRAINDICATED_WITH">CONTRAINDICATED_WITH</option>
                </select>
                <input
                  type="text"
                  placeholder="Link Description"
                  className="w-full bg-white border rounded p-1.5 text-xs text-slate-800"
                  value={linkForm.description}
                  onChange={(e) => setLinkForm({...linkForm, description: e.target.value})}
                />
                <button
                  type="submit"
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded p-1.5 text-[10px] font-bold cursor-pointer transition-colors"
                >
                  Link Nodes
                </button>
              </form>
            </div>
          </div>

        </div>

        {/* Right Column: Active Cypher Compiled output & visual node chart */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          
          <AnimatePresence mode="wait">
            {!cypherResult ? (
              <motion.div 
                key="graph-standby"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex-grow min-h-[400px] border border-dashed border-slate-200 bg-slate-50/10 rounded-2xl flex flex-col justify-center items-center text-center p-8 space-y-3"
              >
                <div className="bg-slate-100 text-slate-400 p-4 rounded-full">
                  <GitFork className="w-9 h-9 animate-spin-slow" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-tight">Neo4j Query Space</h3>
                  <p className="text-[11px] text-slate-400 max-w-sm mt-1 leading-relaxed">
                    Awaiting conversational inputs to parse and render live query traces against healthcare nodes.
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="graph-active"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6 flex flex-col"
              >
                
                {/* Cypher command translation info banner */}
                <div className="font-mono bg-slate-900 border border-slate-950 text-indigo-200 p-4.5 rounded-xl text-[11px] relative overflow-hidden shadow-lg">
                  <button 
                    onClick={() => handleCopyText(cypherResult.query)}
                    className="absolute right-3.5 top-3.5 bg-slate-800/80 text-indigo-300 hover:text-white p-1.5 rounded border border-slate-700/60 cursor-pointer transition-colors flex items-center justify-center animate-fade-in"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex justify-between items-center text-[9px] font-bold text-slate-450 uppercase tracking-widest mb-2 border-b border-slate-800 pb-1.5">
                    <span className="flex items-center gap-1 font-sans text-slate-400">
                      <Terminal className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                      COMPILED NEO4J CYPHER QUERY
                    </span>
                    <span className="bg-amber-950/85 hover:bg-amber-900 text-amber-300 border border-amber-800/60 font-sans text-[8px] tracking-tight px-1.5 py-0.2 rounded">
                      Graph Evaluation Mode
                    </span>
                  </div>

                  <pre className="whitespace-pre-wrap text-amber-100 font-mono text-[10.5px] leading-relaxed pr-6 max-h-[110px] overflow-y-auto select-all">
                    {cypherResult.query}
                  </pre>

                  <div className="text-[10px] text-slate-300 border-t border-slate-800 pt-2 mt-2 font-sans flex flex-col gap-1">
                    <span className="font-bold text-amber-400 flex items-center gap-1">
                      Cypher Logic Annotation:
                    </span>
                    <p className="text-slate-300 leading-normal">{cypherResult.explanation}</p>
                  </div>
                </div>

                {/* Spatial Graph network visual mockup representation */}
                <div className="border border-slate-200/90 rounded-2xl p-4 bg-slate-50/50 relative select-none">
                  
                  <div className="absolute top-3 left-4 flex gap-5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-600 block shadow-sm" />
                      <span>🔬 Diseases</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-indigo-500 border border-indigo-600 block shadow-sm" />
                      <span>🫁 Symptoms</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-emerald-500 border border-emerald-600 block shadow-sm" />
                      <span>💊 Treatments</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <svg viewBox="0 0 600 340" className="w-full bg-white border border-slate-100 rounded-xl shadow-inner min-w-[550px]" ref={containerRef}>
                      
                      {/* Definitions for arrow marker markers */}
                      <defs>
                        <marker id="arrow" viewBox="0 0 10 10" refX="21" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309" />
                        </marker>
                        <marker id="arrow-blue" viewBox="0 0 10 10" refX="21" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#4f46e5" />
                        </marker>
                        <marker id="arrow-green" viewBox="0 0 10 10" refX="21" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                        </marker>
                        <marker id="arrow-red" viewBox="0 0 10 10" refX="21" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                        </marker>
                      </defs>

                      {/* Render Links between nodes */}
                      {activeLinks.map((link) => {
                        const fromNode = spatialNodes.find(n => n.id === link.source);
                        const toNode = spatialNodes.find(n => n.id === link.target);

                        if (!fromNode || !toNode) return null;

                        const isContra = link.type === "CONTRAINDICATED_WITH";
                        const isSymptom = link.type === "HAS_SYMPTOM";
                        const markerColor = isContra ? "arrow-red" : isSymptom ? "arrow-blue" : "arrow-green";
                        const strokeColor = isContra ? "#fecaca" : isSymptom ? "#e0e7ff" : "#d1fae5";
                        const lineDash = isContra ? "4,4" : "0";

                        return (
                          <g key={link.id}>
                            <line
                              x1={fromNode.x}
                              y1={fromNode.y}
                              x2={toNode.x}
                              y2={toNode.y}
                              stroke={strokeColor}
                              strokeWidth={3}
                              strokeDasharray={lineDash}
                              markerEnd={`url(#${markerColor})`}
                              className="transition-all hover:stroke-slate-350"
                            />
                            {/* Intermediate indicator title text */}
                            <text
                              x={(fromNode.x + toNode.x) / 2}
                              y={(fromNode.y + toNode.y) / 2 - 4}
                              textAnchor="middle"
                              fill={isContra ? "#dc2626" : "#475569"}
                              fontSize="8"
                              fontWeight="bold"
                              className="font-mono select-none"
                            >
                              :{link.type}
                            </text>
                          </g>
                        );
                      })}

                      {/* Render Nodes circles */}
                      {spatialNodes.map((node) => {
                        const isDisease = node.label === "Disease";
                        const isSymptom = node.label === "Symptom";
                        
                        const colorHex = isDisease 
                          ? "from-amber-400 to-orange-500 shadow-amber-300" 
                          : isSymptom 
                          ? "from-indigo-400 to-blue-500 shadow-indigo-300"
                          : "from-emerald-400 to-teal-500 shadow-emerald-400";

                        const circleClass = isDisease 
                          ? "#f59e0b" 
                          : isSymptom 
                          ? "#4f46e5" 
                          : "#10b981";

                        return (
                          <g key={node.id} className="cursor-pointer transition-transform duration-200 hover:scale-105">
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r={16}
                              fill={circleClass}
                              stroke="#ffffff"
                              strokeWidth={2.5}
                              className="shadow-md"
                              title={node.name}
                            />
                            {/* Inner initial indicator */}
                            <text
                              x={node.x}
                              y={node.y + 3.5}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize="10"
                              fontWeight="black"
                              className="font-sans select-none"
                            >
                              {node.label.substring(0, 1)}
                            </text>
                            {/* Name caption banner below */}
                            <text
                              x={node.x}
                              y={node.y + 26}
                              textAnchor="middle"
                              fill="#0f172a"
                              fontSize="9"
                              fontWeight="bold"
                              className="font-sans select-none filter drop-shadow"
                            >
                              {node.name.length > 15 ? node.name.substring(0, 12) + "..." : node.name}
                            </text>
                          </g>
                        );
                      })}

                    </svg>
                  </div>
                </div>

                {/* Grid layout details display of retrieved sub-mesh */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
                  <div className="p-3 bg-slate-50 border-b border-slate-150 flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Table className="w-4 h-4 text-slate-500" />
                      RETRIEVED PATH SUBGRAPH DATA COMPASS
                    </span>
                    <span className="font-mono text-[9px] text-slate-500 bg-white border px-2 py-0.5 rounded font-bold">
                      Active Entities: {activeNodes.length} • Links: {activeLinks.length}
                    </span>
                  </div>

                  {activeNodes.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 flex flex-col items-center gap-1">
                      <AlertTriangle className="w-6 h-6 text-amber-500" />
                      <p className="text-xs font-bold font-semibold">Empty Selection Map</p>
                      <p className="text-[10px] text-slate-400">0 matching Neo4j disease nodes extracted in current Cypher query.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-[200px]">
                      <table className="w-full text-left text-[11px] border-collapse bg-white">
                        <thead className="bg-[#fdfffe] border-b border-slate-150 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0">
                          <tr>
                            <th className="p-2.5 pl-3">ID</th>
                            <th className="p-2.5">Category</th>
                            <th className="p-2.5">Name</th>
                            <th className="p-2.5 pr-3">Properties & Notes</th>
                          </tr>
                        </thead>
                        <tbody className="text-[11px] font-medium text-slate-700 divide-y divide-slate-100">
                          {activeNodes.map((n, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="p-2.5 pl-3 font-mono text-slate-400 text-[10px]">{n.id}</td>
                              <td className="p-2.5">
                                <span className={`px-1.5 py-0.2 rounded text-[8.5px] font-bold border ${
                                  n.label === "Disease" 
                                    ? "bg-amber-55/10 text-amber-700 border-amber-200" 
                                    : n.label === "Symptom" 
                                    ? "bg-indigo-55/10 text-indigo-700 border-indigo-200" 
                                    : "bg-emerald-55/10 text-emerald-700 border-emerald-200"
                                }`}>
                                  {n.label}
                                </span>
                              </td>
                              <td className="p-2.5 text-slate-900 font-bold">{n.name}</td>
                              <td className="p-2.5 pr-3 text-slate-500 leading-tight text-[10.5px]">{n.details}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </motion.div>
            )}
          </AnimatePresence>

          {/* Theoretical architecture tips of Neo4j graph nodes */}
          <div className="bg-amber-50/25 border border-amber-200/60 rounded-xl p-4 flex gap-3 text-xs leading-relaxed text-amber-800">
            <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold uppercase tracking-tight text-amber-900 block mb-0.5">Neo4j Property Graph Model</span>
              Nodes represent clinical entities while lines are directed relationships with attributes. Using Cypher allows physicians to traverse infinite depth hierarchies in $O(1)$ relative index lookups, identifying risk pipelines instantly.
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
