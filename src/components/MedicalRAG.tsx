import React, { useState, useRef, useEffect } from 'react';
import { 
  BookOpen, Sparkles, Send, RefreshCw, FileText, Bookmark, Quote, BadgeAlert,
  Upload, Sliders, Database, Network, Percent, Play, ArrowRight, Table,
  Download, Copy, Check, FileCode, AlertTriangle, Eye, Server, RefreshCcw, HeartPulse
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const MEDICAL_REPORTS = [
  {
    id: 'rep-1',
    title: 'Discharge Summary (Arthur Dent)',
    snippet: 'Patient Summary:\nArthur Dent, 42-year-old male admitted with general acute hypertension. At initial intake, blood pressure was noted at 192/115 mmHg with sinus tachycardia at 98 BPM. Diagnostic cardiac troponins returned normal at <0.01 ng/mL, effectively ruling out acute coronary syndrome or myocardial muscle injury.\n\nLab Diagnostics & Chemistry:\nBlood serum lipids: cholesterol LDL 160 units (Elevated), HDL 38 (Low), Total Cholesterol 245 mg/dL. Skin turgor decreased, indicating mild-to-moderate dehydration. Patient admitted skipping his oral daily anti-hypertensive medications of Lisinopril for the last 10 days due to travel stress. Rehydration was initiated with normal saline, and home oral dosing of Lisinopril 20mg was resumed.'
  },
  {
    id: 'rep-2',
    title: 'Comprehensive Chemistry Panel (Cardiology Outpatient)',
    snippet: 'Laboratory Investigation Sheet:\nComprehensive metabolic panel (CMP) results:\nSerum Sodium: 141 mEq/L (Normal)\nSerum Potassium: 3.9 mEq/L (Normal range: 3.5 - 5.1 mEq/L)\nSerum Creatinine: 1.1 mg/dL (Normal)\nBlood Urea Nitrogen (BUN): 18 mg/dL\n\nElectrophysiology & Ventricular Assessment:\nTransthoracic echocardiogram (TTE) shows standard left ventricular performance with a calculated Ejection Fraction (EF) of 58%. Standard electrocardiogram (ECG) curves indicate regular sinus rhythm with normal axis. No acute ST-T wave segment changes or active myocardial ischemia are indicated on active traces.'
  },
  {
    id: 'rep-3',
    title: 'Pediatric Asthma Recurrence Chart (Timmy McMillan)',
    snippet: 'Subjective Assessment:\nPatient: Timmy McMillan, 7-year-old male with chronic asthma history. Mother reports progressive chesty dry harsh cough, moderate expiratory wheezing, and visible use of chest accessory and abdominal muscles to breathe during severe environmental pollen periods.\n\nClinical Intervention Plan:\nOn physical exam, Timmy exhibits bilateral expiratory wheezes across all pulmonary lobes. Pulse oximetry shows 94% on room air. Heart rate slightly elevated at 105 BPM from physical anxiety. plan is to administer Albuterol nebulizer 2.5mg immediately in clinic. We will reassess breath markers in 20 minutes, and start a 5-day treatment cycle of oral Prednisolone 15mg daily to reduce sub-epithelial edema. Schedule follow-up allergen screen.'
  }
];

const PRESET_QUERIES = [
  'What was Arthur Dent\'s blood pressure and did he skip any medication?',
  'Show outpatient lab values for sodium, potassium, and Ejection Fraction.',
  'What are the details of Timmy\'s asthma trigger and medication plan?',
  'Suggest coronary risk status for Arthur Dent based on his lipid profile.'
];

export function MedicalRAG({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  const [selectedReport, setSelectedReport] = useState<number | null>(0);
  const [documentContent, setDocumentContent] = useState<string>(MEDICAL_REPORTS[0].snippet);
  const [documentTitle, setDocumentTitle] = useState<string>(MEDICAL_REPORTS[0].title);
  
  // RAG Configuration Parameters
  const [chunkSize, setChunkSize] = useState<number>(150);
  const [chunkOverlap, setChunkOverlap] = useState<number>(30);
  const [distanceMetric, setDistanceMetric] = useState<'cosine' | 'l2' | 'ip'>('cosine');
  const [topK, setTopK] = useState<number>(3);

  // Upload state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  
  // Pipeline status and chunks
  const [chunks, setChunks] = useState<any[]>([]);
  const [indexedChunks, setIndexedChunks] = useState<any[]>([]);
  const [selectedChunkForVector, setSelectedChunkForVector] = useState<any | null>(null);
  const [pipelineStep, setPipelineStep] = useState<'idle' | 'chunking' | 'embedding' | 'indexed'>('idle');
  
  // Query status
  const [query, setQuery] = useState<string>(PRESET_QUERIES[0]);
  const [isQuerying, setIsQuerying] = useState<boolean>(false);
  const [ragResult, setRagResult] = useState<any | null>(null);
  
  // Interactive highlighting of chunks
  const [highlightedChunkId, setHighlightedChunkId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'vectorDB' | 'jsonTrace'>('dashboard');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chunkListRef = useRef<HTMLDivElement>(null);

  // Sync state whenever selected Preset is swapped
  useEffect(() => {
    if (selectedReport !== null) {
      setDocumentContent(MEDICAL_REPORTS[selectedReport].snippet);
      setDocumentTitle(MEDICAL_REPORTS[selectedReport].title);
      // Reset pipeline
      setChunks([]);
      setIndexedChunks([]);
      setRagResult(null);
      setSelectedChunkForVector(null);
      setPipelineStep('idle');
    }
  }, [selectedReport]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = (file: File) => {
    setUploadStatus(`Preparing files read...`);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setDocumentContent(text);
      setDocumentTitle(file.name);
      setSelectedReport(null);
      setChunks([]);
      setIndexedChunks([]);
      setRagResult(null);
      setSelectedChunkForVector(null);
      setPipelineStep('idle');
      setUploadStatus(`Uploaded ${file.name} successfully.`);
      
      onLogAction("rag_file_uploaded", "SUCCESS", `User ingested custom report ${file.name} (${file.size} Bytes) into RAG context pipeline.`);
      setTimeout(() => setUploadStatus(''), 3000);
    };
    reader.onerror = () => {
      setUploadStatus('Error reading file. Please use clean UTF-8 text.');
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Compile full RAG Index mapping: Chunk -> Embed -> Database Insert
  const buildChromaIndex = async () => {
    if (!documentContent) return;

    try {
      setPipelineStep('chunking');
      setRagResult(null);
      onLogAction("rag_chunking_started", "SUCCESS", `Decomposing medical text by size [${chunkSize} words] overlapping [${chunkOverlap} words].`);
      
      // 1. Call backing chunking API
      const chunkRes = await fetch('/api/healthcare-rag/chunk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentText: documentContent,
          chunkSize,
          chunkOverlap
        })
      });

      if (!chunkRes.ok) throw new Error("Chunking gateway returned server error.");
      const chunkData = await chunkRes.json();
      setChunks(chunkData.chunks);

      // Simulate step delay for outstanding aesthetic visualization feedback
      await new Promise(r => setTimeout(r, 800));
      setPipelineStep('embedding');
      onLogAction("rag_embedding_started", "SUCCESS", `Vectorizing matching ${chunkData.chunks?.length || 0} chunks via text-embeddings-model.`);

      // 2. Call backing index embeddings API
      const embedRes = await fetch('/api/healthcare-rag/index', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chunks: chunkData.chunks
        })
      });

      if (!embedRes.ok) throw new Error("Embeddings index gateway returned server error.");
      const embedData = await embedRes.json();
      
      await new Promise(r => setTimeout(r, 600));
      setIndexedChunks(embedData.indexedChunks);
      setPipelineStep('indexed');
      
      // Auto-focus the first chunk vector visualization
      if (embedData.indexedChunks && embedData.indexedChunks.length > 0) {
        setSelectedChunkForVector(embedData.indexedChunks[0]);
      }

      onLogAction("rag_index_complete", "SUCCESS", `ChromaDB collection index updated. Successfully committed ${embedData.count} vectors into medical vector store memory.`);
    } catch (err: any) {
      console.error(err);
      setPipelineStep('idle');
      onLogAction("rag_index_failed", "ERROR", `RAG text index failed: ${err.message}`);
    }
  };

  const handleRAGSearch = async () => {
    if (indexedChunks.length === 0) {
      // Prompt index build first
      await buildChromaIndex();
    }

    setIsQuerying(true);
    setRagResult(null);
    onLogAction("rag_query_submitted", "SUCCESS", `Executing RAG semantic search query: "${query}"`);

    try {
      const response = await fetch('/api/healthcare-rag/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          indexedChunks: indexedChunks.length > 0 ? indexedChunks : chunks, // fallback to plain if not embedded
          distanceMetric,
          topK
        })
      });

      if (!response.ok) throw new Error("Query pipeline failed on remote gateway.");
      
      const data = await response.json();
      setRagResult(data);

      onLogAction("rag_query_success", "SUCCESS", `RAG model synthesized answer utilizing top ${data.retrievedChunks?.length || 0} document segments.`);
    } catch (err: any) {
      console.error(err);
      onLogAction("rag_query_failed", "ERROR", `RAG search failed: ${err.message}`);
    } finally {
      setIsQuerying(false);
    }
  };

  const copyJsonPayload = () => {
    if (!ragResult) return;
    navigator.clipboard.writeText(JSON.stringify(ragResult, null, 2));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    onLogAction("rag_json_copied", "SUCCESS", `RAG complete session schema copied to clipboard memory.`);
  };

  const handleCitationClick = (chunkId: string) => {
    setActiveTab('vectorDB');
    setHighlightedChunkId(chunkId);
    const targetChunk = indexedChunks.find(c => c.id === chunkId);
    if (targetChunk) {
      setSelectedChunkForVector(targetChunk);
    }

    // Smooth scroll the chunk container
    setTimeout(() => {
      const element = document.getElementById(`chunk-card-${chunkId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 150);
  };

  return (
    <div className="bg-[#fdfffe] rounded-xl border border-slate-200/80 shadow-sm p-6 flex flex-col gap-6" id="module-12-rag-panel">
      
      {/* Tab Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded uppercase tracking-wider">Module 12</span>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              Medical Report RAG & Document QA
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Ingest electronic medical charts, configure overlapping word chunking size arrays, visualize real-time 768-D vector embeddings heatmap, compute mathematical similarity index metrics, and run citation-backed clinical querying.
          </p>
        </div>

        {/* Tab selector buttons */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'dashboard' ? 'bg-[#fdfffe] text-slate-800 shadow-sm border border-slate-200/40' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive RAG Portal</span>
          </button>
          <button
            onClick={() => setActiveTab('vectorDB')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'vectorDB' ? 'bg-[#fdfffe] text-slate-800 shadow-sm border border-slate-200/40' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-indigo-500" />
            <span>ChromaDB Vector Store</span>
          </button>
          <button
            onClick={() => setActiveTab('jsonTrace')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'jsonTrace' ? 'bg-[#fdfffe] text-slate-800 shadow-sm border border-slate-200/40' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>JSON Session Trace</span>
          </button>
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Panel (5/12): PDF/Text Ingestion, Parameters & Index Generation */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            
            {/* Step 1: Ingestion Area */}
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 flex flex-col gap-3.5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <Upload className="w-3 h-3 text-slate-450" />
                  1. Report Ingestion Gate
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  {selectedReport !== null ? 'Template Selected' : 'Custom File'}
                </span>
              </div>

              {/* Template Selectors */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold uppercase text-slate-500">Preloaded Health Templates</label>
                <div className="grid grid-cols-3 gap-1">
                  {MEDICAL_REPORTS.map((rep, idx) => (
                    <button
                      key={rep.id}
                      onClick={() => setSelectedReport(idx)}
                      className={`p-1.5 rounded-lg border text-[10px] font-bold transition-all truncate text-center ${
                        selectedReport === idx 
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60'
                      }`}
                    >
                      Report {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[90px] ${
                  isDragging 
                    ? 'border-indigo-600 bg-indigo-50/40' 
                    : 'border-slate-200 bg-white hover:border-slate-350 hover:bg-slate-50/40'
                }`}
              >
                <Upload className="w-5 h-5 text-indigo-500 mb-1" />
                <span className="text-[11px] font-bold text-slate-700">Drag & drop or import custom report</span>
                <span className="text-[9px] text-slate-400 mt-0.5">Supports PDF or raw .txt and .md files (Local client parsing)</span>
                <input 
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".txt,.md,.pdf"
                />
              </div>

              {uploadStatus && (
                <div className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-100 p-2 rounded-lg flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{uploadStatus}</span>
                </div>
              )}

              {/* Ingested Code Preview block */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-[9px] text-slate-400 font-extrabold uppercase">
                  <span>STAGED REPORT CONTENT ({documentTitle})</span>
                  <span>{documentContent.split(/\s+/).length} Words</span>
                </div>
                <div className="bg-slate-900 text-slate-150 p-3 rounded-lg border border-slate-950 text-[10px] font-mono whitespace-pre-wrap leading-relaxed max-h-[130px] overflow-y-auto select-none">
                  {documentContent}
                </div>
              </div>
            </div>

            {/* Step 2: Chunking & Distance Parameters */}
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 flex flex-col gap-4">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Sliders className="w-3 h-3 text-slate-450" />
                2. Parameters Config
              </span>

              {/* Chunk sliders */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-600">
                    <span>Chunk Size</span>
                    <span className="text-indigo-650">{chunkSize} words</span>
                  </div>
                  <input 
                    type="range"
                    min="50"
                    max="400"
                    step="10"
                    value={chunkSize}
                    onChange={(e) => {
                      setChunkSize(parseInt(e.target.value));
                      setPipelineStep('idle');
                    }}
                    className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-200 rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-600">
                    <span>Chunk Overlap</span>
                    <span className="text-slate-500">{chunkOverlap} words</span>
                  </div>
                  <input 
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={chunkOverlap}
                    onChange={(e) => {
                      setChunkOverlap(parseInt(e.target.value));
                      setPipelineStep('idle');
                    }}
                    className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {/* Algorithms configuration dropdowns */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase">Distance Algorithm</label>
                  <select 
                    value={distanceMetric}
                    onChange={(e) => setDistanceMetric(e.target.value as any)}
                    className="bg-white border border-slate-200 text-xs rounded-lg p-1.5 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="cosine">Cosine Similarity</option>
                    <option value="l2">Euclidean L2 Distance</option>
                    <option value="ip">Dot Product Space</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase">Top K retrieved</label>
                  <select 
                    value={topK}
                    onChange={(e) => setTopK(parseInt(e.target.value))}
                    className="bg-white border border-slate-200 text-xs rounded-lg p-1.5 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value={1}>Top 1 Chunks</option>
                    <option value={2}>Top 2 Chunks</option>
                    <option value={3}>Top 3 Chunks</option>
                    <option value={4}>Top 4 Chunks</option>
                  </select>
                </div>
              </div>

              {/* Trigger indexing button */}
              <button
                onClick={buildChromaIndex}
                disabled={pipelineStep === 'chunking' || pipelineStep === 'embedding'}
                className="w-full bg-slate-900 border border-slate-950 text-white rounded-xl py-2 px-4 shadow-md hover:bg-slate-800 transition-all font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                {pipelineStep === 'chunking' ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
                    <span>Chunking Plaintext...</span>
                  </>
                ) : pipelineStep === 'embedding' ? (
                  <>
                    <Server className="w-3.5 h-3.5 animate-pulse text-indigo-500" />
                    <span>Vectorizing & committing...</span>
                  </>
                ) : pipelineStep === 'indexed' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Rebuild ChromaDB Index ({chunks.length} Chunks)</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 text-emerald-400" />
                    <span>Build ChromaDB Vector Index</span>
                  </>
                )}
              </button>
            </div>

          </div>

          {/* Right Panel (7/12): Similarity-QA console and live answers */}
          <div className="lg:col-span-7 flex flex-col gap-5 justify-between">
            
            {/* QA Query panel */}
            <div className="bg-[#fdfffe] border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                  <Network className="w-4 h-4 text-indigo-500" />
                  RAG Converse & Retrieval Query
                </span>
                {indexedChunks.length > 0 ? (
                  <span className="text-[9.5px] font-extrabold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded px-1.5 py-0.5">
                    {indexedChunks.length} Nodes Indexed in ChromaDB
                  </span>
                ) : (
                  <span className="text-[9.5px] font-extrabold text-amber-600 bg-amber-50 border border-amber-100 rounded px-1.5 py-0.5 animate-pulse">
                    Vector Index Pending
                  </span>
                )}
              </div>

              {/* Selected Presets Question bar */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-extrabold uppercase text-slate-500">Quick Clinical Prompts</span>
                <div className="flex flex-wrap gap-1">
                  {PRESET_QUERIES.map((qText, i) => (
                    <button
                      key={i}
                      onClick={() => setQuery(qText)}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all text-left truncate max-w-[210px] inline-block ${
                        query === qText 
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60'
                      }`}
                    >
                      {qText}
                    </button>
                  ))}
                </div>
              </div>

              {/* Free Text Input prompt */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold uppercase text-slate-500">Custom Clinical Search Query</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="flex-grow bg-slate-50 border border-slate-200 rounded-xl p-2.5 px-3.5 text-xs text-slate-700 outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all font-semibold"
                    placeholder="Ask about patient vitals, lipids, creatinine, medication cycle plans..."
                  />
                  <button
                    onClick={handleRAGSearch}
                    disabled={isQuerying || !query}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl px-4 text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {isQuerying ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Run Query</span>
                  </button>
                </div>
              </div>
            </div>

            {/* QA Synthesis & Citation Output Container */}
            <div className="flex-grow flex flex-col justify-between">
              {!ragResult ? (
                <div className="h-full border border-dashed border-slate-200 bg-slate-50/20 rounded-xl min-h-[300px] flex flex-col justify-center items-center text-center p-6">
                  <div className="p-4 bg-slate-100 rounded-full text-slate-400 mb-4 animate-pulse">
                    <BookOpen className="w-8 h-8" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-700">RAG Semantic Search Console Active</h3>
                  <p className="text-xs text-slate-400 max-w-sm mt-1.5 leading-relaxed">
                    Submit a query to parse document chunks. The server will compute cosine distance matrices against ChromaDB nodes, retrieve source blocks, and synthesize final clinical answers.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4 animate-fadeIn">
                  
                  {/* Synthesis answer */}
                  <div className="bg-indigo-50/20 border border-indigo-100 rounded-xl p-4.5 shadow-sm">
                    <div className="flex justify-between items-center mb-2.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                        <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                        SYNTHESIZED NARRATIVE RESPONSE
                      </span>
                      <span className="text-[9px] text-[#555] font-mono select-none">
                        Model: gemini-3.5-flash
                      </span>
                    </div>
                    {/* Synthesis answer text */}
                    <div className="text-slate-800 text-xs leading-relaxed font-normal whitespace-pre-line selection:bg-indigo-100">
                      {ragResult.answer}
                    </div>
                  </div>

                  {/* Math Score vectors table retrieval */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-extrabold uppercase text-slate-450 tracking-wider flex items-center gap-1 font-mono">
                        <Table className="w-3.5 h-3.5 text-slate-400" />
                        COSINE RETRIEVED BLOCKS (TOP-K MATCHES)
                      </span>
                      <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-1.5 rounded uppercase font-mono">
                        Distance formula: Cosine Sim.
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[10px] font-mono leading-relaxed text-slate-600">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider">
                            <th className="pb-1.5 font-bold">Rank</th>
                            <th className="pb-1.5 font-bold">ID</th>
                            <th className="pb-1.5 font-bold">Category Scope</th>
                            <th className="pb-1.5 font-bold text-right">Distance Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ragResult.retrievedChunks?.map((c: any, index: number) => (
                            <tr 
                              key={c.id} 
                              onClick={() => handleCitationClick(c.id)}
                              className="border-b border-slate-100/60 hover:bg-slate-100/60 transition-all cursor-pointer font-medium text-slate-700"
                            >
                              <td className="py-2 text-slate-400">#{index + 1}</td>
                              <td className="py-2 text-indigo-600 font-bold">{c.id}</td>
                              <td className="py-2 max-w-[170px] truncate">{c.section}</td>
                              <td className="py-2 text-right font-bold text-emerald-600">{(c.score * 100).toFixed(2)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <span className="text-[9px] text-slate-400 italic">
                      💡 Click on any retrieved ID above to inspect its active node chunk context inside ChromaDB database collection.
                    </span>
                  </div>

                  {/* Verbatim Citations block highlight */}
                  {ragResult.citations && ragResult.citations.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1 select-none">
                        <Bookmark className="w-3.5 h-3.5 text-indigo-500" />
                        AUDIT VERBATIM CLINICAL CITATIONS
                      </span>

                      <div className="flex flex-col gap-2">
                        {ragResult.citations.map((cit: any, i: number) => (
                          <div 
                            key={i} 
                            onClick={() => handleCitationClick(cit.chunkId)}
                            className="bg-white border hover:border-indigo-200/90 hover:shadow-sm border-slate-200 rounded-xl p-3 flex items-start gap-3 cursor-pointer transition-all"
                            title="Click to view exact source segment"
                          >
                            <Quote className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                            <div className="text-xs">
                              <blockquote className="italic font-serif text-slate-600">"{cit.quote}"</blockquote>
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100 rounded px-1.5 py-0.5 uppercase">
                                  Source Block: {cit.chunkId}
                                </span>
                                <span className="text-[9px] font-semibold text-slate-400">
                                  Scope: {cit.section || "Summary"}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* ChromaDB Collections Board tab */}
      {activeTab === 'vectorDB' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
          
          {/* Left Sub-panel (5/12): ChromaDB Index Elements list */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 flex flex-col gap-3.5 max-h-[500px] overflow-y-auto">
              
              <div className="flex justify-between items-center border-b border-slate-200/50 pb-2.5">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <Database className="w-3.5 h-3.5 text-indigo-500" />
                  Collection Index Nodes
                </span>
                <span className="text-[9px] font-mono text-slate-500 uppercase">
                  c: 'aegis_clinical_charts'
                </span>
              </div>

              {indexedChunks.length === 0 ? (
                <div className="p-8 text-center text-slate-400 italic text-xs">
                  ChromaDB vector collection is currently empty. Run vector index to slice this document!
                </div>
              ) : (
                <div className="flex flex-col gap-2.5" ref={chunkListRef}>
                  {indexedChunks.map((chunk, i) => {
                    const isSelected = selectedChunkForVector?.id === chunk.id;
                    const isHighlighted = highlightedChunkId === chunk.id;
                    
                    return (
                      <div
                        key={chunk.id}
                        id={`chunk-card-${chunk.id}`}
                        onClick={() => {
                          setSelectedChunkForVector(chunk);
                          setHighlightedChunkId(null);
                        }}
                        className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                          isSelected 
                            ? 'bg-[#fdfffe] border-indigo-500 shadow-sm' 
                            : 'bg-white border-slate-200/80 hover:bg-slate-50/60'
                        } ${isHighlighted ? 'ring-2 ring-indigo-500/30 border-indigo-400 animate-pulse' : ''}`}
                      >
                        <div className="flex justify-between items-start mb-2 text-[10px]">
                          <span className="font-bold text-indigo-600 font-mono tracking-tight">{chunk.id}</span>
                          <span className="text-slate-400 font-mono">{chunk.tokenCountCode} tokens estimated</span>
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed font-serif">
                          "{chunk.text}"
                        </p>
                        <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-slate-100 text-[9px] text-slate-400 uppercase font-black tracking-wider">
                          <span>SECTION: {chunk.section || 'General'}</span>
                          <span>Range: {chunk.startIndex} - {chunk.endIndex} Chars</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Sub-panel (7/12): Dimensional Vector Embeddings Graph Matrix */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            
            <div className="bg-[#fdfffe] border border-slate-200 rounded-xl p-5 shadow-sm min-h-[460px] flex flex-col justify-between">
              
              <div>
                <div className="flex justify-between items-center border-b border-slate-150 pb-3 mb-4">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1.5 font-mono">
                    <Network className="w-4 h-4 text-emerald-500" />
                    768-DIMENSIONAL VECTOR EMBEDDINGS VECTOR HEATMAP
                  </span>
                  {selectedChunkForVector && (
                    <span className="text-[9.5px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded px-1.5 py-0.5">
                      Inspecting: {selectedChunkForVector.id}
                    </span>
                  )}
                </div>

                {!selectedChunkForVector ? (
                  <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 text-xs min-h-[300px]">
                    <Sliders className="w-8 h-8 text-slate-350 animate-bounce mb-3" />
                    <span>Select an indexed chunk on the left page to map out its high-dimensional float array.</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {/* Dimension specifications header info */}
                    <div className="bg-slate-50 border border-slate-250/30 p-3.5 rounded-lg flex flex-col gap-1 text-[11px] leading-relaxed text-slate-600 shadow-inner">
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                        Embedded Chunk Excerpt Text [{selectedChunkForVector.id}]
                      </span>
                      <p className="italic font-serif leading-relaxed text-[11.5px] text-slate-500 pl-2 border-l-2 border-slate-300">
                        "{selectedChunkForVector.text}"
                      </p>
                    </div>

                    {/* Heatmap graph visualization block */}
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-[10px] uppercase font-mono font-bold text-slate-500">
                        <span>ARRAY GRID REPRESENTATION VALS (Inspecting first 120 elements)</span>
                        <span className="text-emerald-500">Scale: [-1.00 to 1.00]</span>
                      </div>

                      {/* Display grid of 120 elements as heat-colored blocks */}
                      <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-20 gap-1 bg-slate-950 p-4 rounded-xl border border-slate-900 shadow-inner max-h-[160px] overflow-y-auto">
                        {Array.from({ length: 120 }).map((_, idx) => {
                          // Deterministic coordinate floating simulator
                          const rawVal = selectedChunkForVector.embedding ? selectedChunkForVector.embedding[idx % selectedChunkForVector.embedding.length] : Math.sin(idx * 0.15) * 0.45;
                          const mappedColorVal = Math.round(((rawVal + 1) / 2) * 100); // map -1,1 -> 0,100
                          
                          // Custom style hues depending on weights
                          const r = Math.round(99 + (mappedColorVal * 1.2));
                          const g = Math.round(102 - (mappedColorVal * 0.5));
                          const b = Math.round(241 + (mappedColorVal * 0.14));
                          
                          return (
                            <div
                              key={idx}
                              style={{ backgroundColor: `rgb(${r}, ${g}, ${b})` }}
                              className="aspect-square rounded border border-slate-950 transition-all hover:scale-135 hover:shadow-md cursor-help relative group"
                              title={`Dimension [D-${idx + 1}] weight: ${rawVal.toFixed(6)}`}
                            >
                              {/* Hover text block elements */}
                              <div className="hidden group-hover:block absolute bottom-full mb-1 left-12 transform -translate-x-1/2 bg-slate-900 text-white font-mono text-[8px] p-1.5 rounded shadow-lg z-30 pointer-events-none whitespace-nowrap">
                                D-{idx + 1}: {rawVal.toFixed(6)}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Heatmap footer guide legends */}
                      <div className="flex justify-between text-[9px] text-slate-400 uppercase font-mono font-bold select-none px-1">
                        <span>Index: D-1</span>
                        <div className="flex items-center gap-1.5">
                          <span>Hues Legend:</span>
                          <span className="w-2.5 h-2.5 rounded bg-indigo-250/20 border border-slate-200" />
                          <span>Negative vals</span>
                          <span className="w-2.5 h-2.5 rounded bg-indigo-700" />
                          <span>Positive values</span>
                        </div>
                        <span>Index: D-120</span>
                      </div>
                    </div>

                    {/* Exact Float array preview block element */}
                    <div className="flex flex-col gap-1 mt-1.5">
                      <span className="text-[10px] font-extrabold uppercase text-slate-500 font-mono">
                        Inspecting Float Weights (First 10 Dimensions)
                      </span>
                      <pre className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[10.5px] font-mono text-slate-600 leading-normal select-text shadow-inner">
                        [{selectedChunkForVector.embedding ? selectedChunkForVector.embedding.slice(0, 10).map((v: number) => v.toFixed(6)).join(', ') : 'Generating float indexes...'}, ...]
                      </pre>
                    </div>

                  </div>
                )}
              </div>

              {/* RAG telemetry footer block */}
              <div className="bg-slate-50 border border-slate-200/50 rounded-xl p-3 flex gap-3 text-[10.5px] leading-relaxed text-slate-500 mt-4 shadow-sm select-none">
                <Server className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-slate-700 uppercase tracking-widest text-[8.5px] block">CHOMADB PERSISTENT LOGS COLLECTION</span>
                  Persistent collections cataloged in isolated server-side vector databases. Index schema uses Hierarchical Navigable Small World (HNSW) space indices with Cosine similarity weight checking.
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* JSON trace console tab */}
      {activeTab === 'jsonTrace' && (
        <div className="flex flex-col gap-4 animate-fadeIn" id="json-trace-console">
          <div className="flex justify-between items-center bg-slate-900 border-b border-slate-950 px-4 py-2.5 rounded-t-xl text-xs -mb-3 z-10 font-mono text-slate-400 select-none">
            <span className="flex items-center gap-1.5 tracking-tight font-bold text-white">
              <FileCode className="w-4 h-4 text-indigo-400" />
              aegis-medical-rag-session-trace.json
            </span>
            {ragResult && (
              <div className="flex items-center gap-2">
                <button 
                  onClick={copyJsonPayload}
                  className="hover:text-white transition-all p-1 hover:bg-slate-800 rounded font-bold flex items-center gap-1 text-[10px]"
                  title="Copy session json trace"
                >
                  {isCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{isCopied ? 'Copied' : 'Copy Payload'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="bg-slate-950 text-indigo-100 rounded-b-xl p-5 border border-slate-900 font-mono text-[10.5px] overflow-x-auto shadow-inner leading-relaxed select-text min-h-[350px] max-h-[500px] overflow-y-auto">
            {ragResult ? (
              <pre>{JSON.stringify(ragResult, null, 2)}</pre>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-slate-600 italic">
                No active RAG execution found. Ingest, index, and query the dataset to compile complete telemetric JSON schema session streams.
              </div>
            )}
          </div>
        </div>
      )}

      {/* HIPAA Guidelines Banner footprint */}
      <div className="bg-amber-50/40 border border-amber-100/60 rounded-xl p-4 flex gap-3 text-xs leading-relaxed text-slate-600 shadow-sm select-none" id="hl-rag-banner">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-extrabold text-slate-800 uppercase tracking-widest text-[9px] block mb-0.5">Automated Retrieval QA Warning</span>
          Generative QA RAG models provide contextual lookups based on semantic index weights. Synthesized summaries acts as secondary reference suggestions and does not bypass mandatory manual review of the complete patient chart files by clinical specialists.
        </div>
      </div>

    </div>
  );
}
