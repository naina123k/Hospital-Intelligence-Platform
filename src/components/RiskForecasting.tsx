import React, { useState, useEffect } from 'react';
import { 
  Activity, Sliders, ShieldAlert, Sparkles, Database, Network, Percent, Play, ArrowRight, Table,
  Download, Copy, Check, FileCode, AlertTriangle, Info, Cpu, RefreshCw, Layers, Zap, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PredictionResponse {
  success: boolean;
  inputs: {
    systolicBP: number;
    heartRate: number;
    respiratoryRate: number;
    serumCreatinine: number;
    patientAge: number;
    priorAdmissions: number;
    comorbidities: number;
  };
  modelSettings: {
    rounds: number;
    eta: number;
    baseScore: number;
  };
  predictions: {
    readmissionRisk: number;
    severityScore: number;
    emergencyRisk: number;
  };
  shapWaterfall: {
    baseValue: number;
    finalValue: number;
    features: Array<{ feature: string; riskShift: number; direction: 'push' | 'pull' }>;
  };
  featureImportance: Array<{ feature: string; gain: number; weight: number }>;
  ensembleTraces: {
    readmit: any[];
    severity: any[];
    emergency: any[];
  };
  decisionTrees: {
    readmisson: any[];
    severity: any[];
    emergency: any[];
  };
}

export function RiskForecasting({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  // Input features (interactive)
  const [systolicBP, setSystolicBP] = useState<number>(142);
  const [heartRate, setHeartRate] = useState<number>(94);
  const [respiratoryRate, setRespiratoryRate] = useState<number>(20);
  const [serumCreatinine, setSerumCreatinine] = useState<number>(1.4);
  const [patientAge, setPatientAge] = useState<number>(68);
  const [priorAdmissions, setPriorAdmissions] = useState<number>(2);
  const [comorbidities, setComorbidities] = useState<number>(1);

  // Model settings
  const [boostingRounds, setBoostingRounds] = useState<number>(3);
  const [learningRate, setLearningRate] = useState<number>(0.3);
  const [baseScore, setBaseScore] = useState<number>(0.35);

  // State management
  const [isComputing, setIsComputing] = useState<boolean>(false);
  const [riskData, setRiskData] = useState<PredictionResponse | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [expandedSection, setExpandedSection] = useState<'params' | 'shap' | 'trees' | 'importance'>('shap');
  const [selectedOutcomeTree, setSelectedOutcomeTree] = useState<'readmit' | 'severity' | 'emergency'>('readmit');

  // Trigger server-side XGBoost pipeline
  const calculateXGBoostPrediction = async () => {
    setIsComputing(true);
    try {
      const response = await fetch('/api/predict-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systolicBP,
          heartRate,
          respiratoryRate,
          serumCreatinine,
          patientAge,
          priorAdmissions,
          comorbidities,
          boostingRounds,
          learningRate,
          baseScore
        })
      });

      if (!response.ok) throw new Error("XGBoost prediction service returned error.");
      const data: PredictionResponse = await response.json();
      setRiskData(data);
      
      onLogAction("risk_prediction_compiled", "SUCCESS", `XGBoost Risk service recalculated. Readmit: ${data.predictions.readmissionRisk}%, Severity: ${data.predictions.severityScore}%, Code-Blue: ${data.predictions.emergencyRisk}%`);
    } catch (err: any) {
      console.error(err);
      onLogAction("risk_prediction_failed", "ERROR", `Risk prediction evaluation failure: ${err.message}`);
    } finally {
      setIsComputing(false);
    }
  };

  // Run calculation on initial mount and when inputs change
  useEffect(() => {
    calculateXGBoostPrediction();
  }, [systolicBP, heartRate, respiratoryRate, serumCreatinine, patientAge, priorAdmissions, comorbidities, boostingRounds, learningRate, baseScore]);

  // Quick preset patients to demonstrate risk scaling
  const loadPatientPreset = (preset: 'stable' | 'hypotensive' | 'geriatric_severe' | 'chronic_cardiac') => {
    switch (preset) {
      case 'stable':
        setSystolicBP(120);
        setHeartRate(72);
        setRespiratoryRate(14);
        setSerumCreatinine(0.85);
        setPatientAge(45);
        setPriorAdmissions(0);
        setComorbidities(0);
        onLogAction("risk_preset_loaded", "SUCCESS", "Loaded baseline healthy patient preset.");
        break;
      case 'hypotensive':
        setSystolicBP(88);
        setHeartRate(118);
        setRespiratoryRate(25);
        setSerumCreatinine(1.9);
        setPatientAge(52);
        setPriorAdmissions(1);
        setComorbidities(2);
        onLogAction("risk_preset_loaded", "SUCCESS", "Loaded acute hypotensive emergency patient preset.");
        break;
      case 'geriatric_severe':
        setPatientAge(84);
        setSystolicBP(165);
        setHeartRate(92);
        setRespiratoryRate(22);
        setSerumCreatinine(1.6);
        setPriorAdmissions(4);
        setComorbidities(3);
        onLogAction("risk_preset_loaded", "SUCCESS", "Loaded geriatric high-severity high-readmit preset.");
        break;
      case 'chronic_cardiac':
        setSystolicBP(148);
        setHeartRate(102);
        setRespiratoryRate(19);
        setSerumCreatinine(1.3);
        setPatientAge(67);
        setPriorAdmissions(3);
        setComorbidities(1);
        onLogAction("risk_preset_loaded", "SUCCESS", "Loaded sub-acute chronic cardio-renal patient preset.");
        break;
    }
  };

  const copyJsonPayload = () => {
    if (!riskData) return;
    navigator.clipboard.writeText(JSON.stringify(riskData, null, 2));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    onLogAction("risk_json_copied", "SUCCESS", "Risk prediction and tree trace schema copied to clipboard.");
  };

  // Helper colors based on risk weight
  const getRiskColor = (prob: number) => {
    if (prob >= 70) return 'text-rose-600 bg-rose-50 border-rose-100';
    if (prob >= 40) return 'text-amber-600 bg-amber-50 border-amber-100';
    return 'text-emerald-600 bg-emerald-50 border-emerald-100';
  };

  const getRiskBarColor = (prob: number) => {
    if (prob >= 70) return 'bg-rose-500';
    if (prob >= 40) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="bg-[#fdfffe] rounded-xl border border-slate-200/80 shadow-sm p-6 flex flex-col gap-6" id="module-13-risk-panel">
      
      {/* Module Cover Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded uppercase tracking-wider">Module 13</span>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-600 animate-pulse" />
              XGBoost Clinical Risk Prediction Service & Explainability
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Evaluate prognostic patient risks using a server-side Gradient Boosted Decision Tree (XGBoost) engine. Features a dynamic SHAP-style (Shapley Values) local explanation waterfall and interactive decision path tree activation graphs.
          </p>
        </div>

        {/* Preset Simulators */}
        <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
          <button 
            onClick={() => loadPatientPreset('stable')}
            className="px-2.5 py-1.5 text-[10px] font-bold text-slate-600 bg-[#fdfffe] hover:text-slate-800 rounded-lg shadow-sm border border-slate-205/30 transition-all cursor-pointer"
          >
            Stable Patient preset
          </button>
          <button 
            onClick={() => loadPatientPreset('hypotensive')}
            className="px-2.5 py-1.5 text-[10px] font-bold text-rose-700 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
          >
            Vitals Shock
          </button>
          <button 
            onClick={() => loadPatientPreset('geriatric_severe')}
            className="px-2.5 py-1.5 text-[10px] font-bold text-amber-700 hover:bg-amber-50 rounded-lg transition-all cursor-pointer"
          >
            Geriatric Complex
          </button>
          <button 
            onClick={() => loadPatientPreset('chronic_cardiac')}
            className="px-2.5 py-1.5 text-[10px] font-bold text-slate-755 hover:bg-slate-200 rounded-lg transition-all cursor-pointer"
          >
            Cardio-Renal Outpatient
          </button>
        </div>
      </div>

      {/* Main Body Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Parameters panel (5/12) */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          
          {/* Patient Vitals & History sliders */}
          <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4.5 flex flex-col gap-4">
            <div className="flex justify-between items-center text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-slate-450" />
                1. Patient Clinical Metrics
              </span>
              {isComputing ? (
                <RefreshCw className="w-3.5 h-3.5 text-indigo-500 animate-spin" />
              ) : (
                <span className="text-emerald-600 bg-emerald-50 px-1 rounded font-mono">Live Sync</span>
              )}
            </div>

            <div className="flex flex-col gap-3.5">
              
              {/* Systolic Blood pressure */}
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Systolic Blood Pressure</span>
                  <span className={`font-mono ${systolicBP < 100 || systolicBP > 160 ? 'text-red-500 font-extrabold' : 'text-slate-600'}`}>
                    {systolicBP} mmHg {systolicBP < 100 ? '(Hypotension)' : systolicBP > 140 ? '(Hypertensive)' : '(Normal)'}
                  </span>
                </div>
                <input 
                  type="range"
                  min="70"
                  max="210"
                  step="2"
                  value={systolicBP}
                  onChange={(e) => setSystolicBP(parseInt(e.target.value))}
                  className="w-full accent-slate-800 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                />
              </div>

              {/* Heart Rate */}
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Heart Rate (Pulse)</span>
                  <span className={`font-mono ${heartRate > 100 || heartRate < 55 ? 'text-amber-600 font-extrabold' : 'text-slate-600'}`}>
                    {heartRate} BPM {heartRate > 100 ? '(Tachycardia)' : heartRate < 60 ? '(Bradycardia)' : '(Vagal Normal)'}
                  </span>
                </div>
                <input 
                  type="range"
                  min="40"
                  max="160"
                  step="2"
                  value={heartRate}
                  onChange={(e) => setHeartRate(parseInt(e.target.value))}
                  className="w-full accent-slate-800 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                />
              </div>

              {/* Respiratory rate */}
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Respiratory Rate</span>
                  <span className={`font-mono ${respiratoryRate > 22 ? 'text-red-500 font-extrabold' : 'text-slate-600'}`}>
                    {respiratoryRate}/min {respiratoryRate > 20 ? '(Tachypnea)' : '(Normal)'}
                  </span>
                </div>
                <input 
                  type="range"
                  min="10"
                  max="35"
                  step="1"
                  value={respiratoryRate}
                  onChange={(e) => setRespiratoryRate(parseInt(e.target.value))}
                  className="w-full accent-slate-800 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                />
              </div>

              {/* Serum Creatinine */}
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Serum Creatinine (Renal Clearance)</span>
                  <span className={`font-mono ${serumCreatinine > 1.3 ? 'text-amber-600 font-extrabold' : 'text-slate-600'}`}>
                    {serumCreatinine.toFixed(2)} mg/dL {serumCreatinine > 1.4 ? '(Impaired clearance)' : '(Healthy)'}
                  </span>
                </div>
                <input 
                  type="range"
                  min="0.4"
                  max="3.0"
                  step="0.1"
                  value={serumCreatinine}
                  onChange={(e) => setSerumCreatinine(parseFloat(e.target.value))}
                  className="w-full accent-slate-800 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                />
              </div>

              {/* Age */}
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Patient Age</span>
                  <span className="font-mono text-slate-600 font-semibold">{patientAge} Years</span>
                </div>
                <input 
                  type="range"
                  min="18"
                  max="95"
                  step="1"
                  value={patientAge}
                  onChange={(e) => setPatientAge(parseInt(e.target.value))}
                  className="w-full accent-slate-800 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5 border-t border-slate-200 pt-3">
                
                {/* Prior admissions */}
                <div className="flex flex-col gap-1 text-xs">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Prior Admissions (1yr)</label>
                  <select
                    value={priorAdmissions}
                    onChange={(e) => setPriorAdmissions(parseInt(e.target.value))}
                    className="p-1 px-2 text-xs bg-white rounded-lg border border-slate-200 font-bold outline-none cursor-pointer focus:ring-1 focus:ring-emerald-500 text-slate-700 text-center"
                  >
                    <option value={0}>0 Admissions</option>
                    <option value={1}>1 Admission</option>
                    <option value={2}>2 Admissions</option>
                    <option value={3}>3 Admissions</option>
                    <option value={4}>4 Admissions</option>
                    <option value={5}>5+ Admissions</option>
                  </select>
                </div>

                {/* Comorbidities */}
                <div className="flex flex-col gap-1 text-xs">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Active Comorbidities</label>
                  <select
                    value={comorbidities}
                    onChange={(e) => setComorbidities(parseInt(e.target.value))}
                    className="p-1 px-2 text-xs bg-white rounded-lg border border-slate-200 font-bold outline-none cursor-pointer focus:ring-1 focus:ring-emerald-500 text-slate-700 text-center"
                  >
                    <option value={0}>0 (No major diseases)</option>
                    <option value={1}>1 active chronic issue</option>
                    <option value={2}>2 major conditions</option>
                    <option value={3}>3+ severe diagnoses</option>
                  </select>
                </div>

              </div>

            </div>
          </div>

          {/* Collapsible Model Settings Configuration */}
          <div className="bg-[#fdfffe] border border-slate-200/80 rounded-xl p-4 flex flex-col gap-3">
            <button 
              onClick={() => setExpandedSection(expandedSection === 'params' ? 'shap' : 'params')}
              className="flex justify-between items-center text-[10px] font-extrabold uppercase text-slate-400 tracking-wider w-full focus:outline-none"
            >
              <span className="flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-emerald-650" />
                2. XGBoost Hyperparameter Settings
              </span>
              <span className="text-slate-500 hover:text-slate-800 text-[11px] font-semibold">
                {expandedSection === 'params' ? 'Collapse' : 'Expand Setting'}
              </span>
            </button>

            {expandedSection === 'params' && (
              <div className="flex flex-col gap-3.5 bg-slate-50 p-3.5 rounded-lg border border-slate-150 animate-slideDown">
                
                {/* Rounds */}
                <div className="flex flex-col gap-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-600">
                    <span>Boosting Trees (Rounds)</span>
                    <span className="font-mono text-emerald-700">{boostingRounds} trees</span>
                  </div>
                  <input 
                    type="range"
                    min="1"
                    max="3"
                    step="1"
                    value={boostingRounds}
                    onChange={(e) => setBoostingRounds(parseInt(e.target.value))}
                    className="accent-emerald-600 cursor-pointer h-1.5"
                  />
                  <span className="text-[9px] text-slate-400">Controls additive model ensemble complexity.</span>
                </div>

                {/* Learning rate */}
                <div className="flex flex-col gap-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-600">
                    <span>Learning Rate (shrinkage eta)</span>
                    <span className="font-mono text-emerald-700">{learningRate}</span>
                  </div>
                  <input 
                    type="range"
                    min="0.1"
                    max="0.5"
                    step="0.05"
                    value={learningRate}
                    onChange={(e) => setLearningRate(parseFloat(e.target.value))}
                    className="accent-emerald-600 cursor-pointer h-1.5"
                  />
                  <span className="text-[9px] text-slate-400">Multiplier applied to each tree node to downscale variance.</span>
                </div>

                {/* Base Score */}
                <div className="flex flex-col gap-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-600">
                    <span>Baseline Expectation Value</span>
                    <span className="font-mono text-emerald-700">{(baseScore * 100).toFixed(0)}%</span>
                  </div>
                  <input 
                    type="range"
                    min="0.1"
                    max="0.8"
                    step="0.05"
                    value={baseScore}
                    onChange={(e) => setBaseScore(parseFloat(e.target.value))}
                    className="accent-emerald-600 cursor-pointer h-1.5"
                  />
                  <span className="text-[9px] text-slate-400">Class probability prior prior to boosting rounds.</span>
                </div>

              </div>
            )}
          </div>

        </div>

        {/* Right Side: Predictions scorecard & Explainers (7/12) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          
          {/* Section 1: Dynamic Recalculated Scorecards */}
          {riskData ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Card 1: Readmission Risk */}
              <div className={`p-4 rounded-xl border flex flex-col justify-between ${getRiskColor(riskData.predictions.readmissionRisk)} shadow-sm transition-all hover:shadow-md`}>
                <div className="flex justify-between items-start">
                  <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-[#555]">Readmission risk</span>
                  <Activity className="w-4 h-4 shrink-0 opacity-80" />
                </div>
                <div className="mt-3">
                  <h4 className="text-xs text-slate-500 font-bold leading-none">30-Day Rate</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-3xl font-extrabold font-mono tracking-tight">
                      {riskData.predictions.readmissionRisk}%
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      {riskData.predictions.readmissionRisk >= 70 ? 'High' : riskData.predictions.readmissionRisk >= 40 ? 'Med' : 'Low'}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-1.5">
                  <div className="h-1.5 bg-white/60 border border-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${getRiskBarColor(riskData.predictions.readmissionRisk)}`}
                      style={{ width: `${riskData.predictions.readmissionRisk}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-500 leading-normal">
                    {riskData.predictions.readmissionRisk >= 70 ? 'Urgent discharge checklist required' : 'Standard discharge protocol'}
                  </span>
                </div>
              </div>

              {/* Card 2: Prognostic Severity Score */}
              <div className={`p-4 rounded-xl border flex flex-col justify-between ${getRiskColor(riskData.predictions.severityScore)} shadow-sm transition-all hover:shadow-md`}>
                <div className="flex justify-between items-start">
                  <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-[#555]">PROGNOSTIC SEVERITY</span>
                  <Layers className="w-4 h-4 shrink-0 opacity-80" />
                </div>
                <div className="mt-3">
                  <h4 className="text-xs text-slate-500 font-bold leading-none">ICU Admissions</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-3xl font-extrabold font-mono tracking-tight">
                      {riskData.predictions.severityScore}%
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      {riskData.predictions.severityScore >= 70 ? 'Severe' : 'Stable'}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-1.5">
                  <div className="h-1.5 bg-white/60 border border-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${getRiskBarColor(riskData.predictions.severityScore)}`}
                      style={{ width: `${riskData.predictions.severityScore}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-500 leading-normal">
                    {riskData.predictions.severityScore >= 70 ? 'ICU evaluation protocol activated' : 'Observation status suitable'}
                  </span>
                </div>
              </div>

              {/* Card 3: Emergency Probability / Code Blue */}
              <div className={`p-4 rounded-xl border flex flex-col justify-between ${getRiskColor(riskData.predictions.emergencyRisk)} shadow-sm transition-all hover:shadow-md`}>
                <div className="flex justify-between items-start">
                  <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-[#555]">CODE-BLUE / URGENT</span>
                  <ShieldAlert className="w-4 h-4 shrink-0 opacity-80 animate-pulse text-rose-500" />
                </div>
                <div className="mt-3">
                  <h4 className="text-xs text-slate-500 font-bold leading-none">Cardiac or Shock</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-3xl font-extrabold font-mono tracking-tight">
                      {riskData.predictions.emergencyRisk}%
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-rose-500">
                      {riskData.predictions.emergencyRisk >= 75 ? 'ALERT' : 'Normal'}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-1.5">
                  <div className="h-1.5 bg-white/60 border border-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${getRiskBarColor(riskData.predictions.emergencyRisk)}`}
                      style={{ width: `${riskData.predictions.emergencyRisk}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-500 leading-normal">
                    {riskData.predictions.emergencyRisk >= 70 ? 'Physiological shock imminent: Mobilize team' : 'Cardiac parameters fully secure'}
                  </span>
                </div>
              </div>

            </div>
          ) : (
            <div className="p-8 border border-slate-200 rounded-xl bg-slate-50 text-center text-xs animate-pulse">
              Computing XGBoost decision parameters...
            </div>
          )}

          {/* Sub Tab bar selector for downstream explainers */}
          <div className="flex gap-2.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setExpandedSection('shap')}
              className={`flex-grow py-1.5 text-[10px] font-black rounded-lg transition-all text-center uppercase tracking-wider cursor-pointer ${
                expandedSection === 'shap' ? 'bg-[#fdfffe] text-emerald-800 shadow-sm border border-slate-150' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              1. Local SHAP Waterfall Explainer
            </button>
            <button
              onClick={() => setExpandedSection('trees')}
              className={`flex-grow py-1.5 text-[10px] font-black rounded-lg transition-all text-center uppercase tracking-wider cursor-pointer ${
                expandedSection === 'trees' ? 'bg-[#fdfffe] text-emerald-800 shadow-sm border border-slate-150' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              2. Interactive Decision Pathway
            </button>
            <button
              onClick={() => setExpandedSection('importance')}
              className={`flex-grow py-1.5 text-[10px] font-black rounded-lg transition-all text-center uppercase tracking-wider cursor-pointer ${
                expandedSection === 'importance' ? 'bg-[#fdfffe] text-emerald-800 shadow-sm border border-slate-150' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              3. Gini Feature Gain
            </button>
          </div>

          {/* Core Panel Display 1: SHAP Waterfall Explainer */}
          {expandedSection === 'shap' && riskData && (
            <div className="bg-[#fdfffe] border border-slate-200/80 rounded-xl p-5 shadow-sm flex flex-col gap-4 animate-fadeIn">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  SHAPLEY WATERFALL EXPLANATION (Readmission risk focus)
                </span>
                <span className="text-[9.5px] font-mono text-slate-500">
                  Base: {riskData.shapWaterfall.baseValue}% ➔ Prediction: {riskData.shapWaterfall.finalValue}%
                </span>
              </div>

              {/* Graphical Explanation representation */}
              <div className="flex flex-col gap-3">
                
                {/* Starting Baseline */}
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 pb-1 border-b border-dashed border-slate-150">
                  <span className="flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                    Model Base Value (Pre-boosting bias expectation)
                  </span>
                  <span className="font-mono">{riskData.shapWaterfall.baseValue}%</span>
                </div>

                {/* Waterfall items list stacked */}
                <div className="flex flex-col gap-2 pt-1">
                  {riskData.shapWaterfall.features.map((item, idx) => {
                    const isPush = item.direction === 'push';
                    return (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${isPush ? 'bg-red-500' : 'bg-blue-500'}`} />
                          <span className="font-semibold text-slate-700">{item.feature}</span>
                        </div>
                        <div className="flex items-center gap-3.5">
                          {/* Visualization bar */}
                          <div className="w-[120px] bg-slate-100 h-2 rounded overflow-hidden select-none relative hidden sm:block">
                            <div 
                              style={{ width: `${Math.min(item.riskShift * 1.5, 100)}%` }}
                              className={`h-full rounded ${isPush ? 'bg-rose-450/80 float-left' : 'bg-blue-450/80 float-right'}`}
                            />
                          </div>
                          {/* Shift marker badge */}
                          <span className={`font-mono font-extrabold px-1.5 py-0.5 rounded text-[10px] ${
                            isPush ? 'text-red-700 bg-red-50' : 'text-blue-700 bg-blue-50'
                          }`}>
                            {isPush ? '+' : '-'}{item.riskShift}% risk shift
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Arrived Outcome target */}
                <div className="flex items-center justify-between text-xs font-black text-slate-800 pt-2 border-t border-dashed border-slate-200 mt-2">
                  <span className="flex items-center gap-1 uppercase tracking-wide">
                    <Zap className="w-4 h-4 text-amber-500" />
                    SIGMOID ENSEMBLE CLASSIFICATION PREDICTION
                  </span>
                  <span className={`font-mono font-black text-sm px-2 py-0.5 rounded ${getRiskColor(riskData.shapWaterfall.finalValue)}`}>
                    {riskData.shapWaterfall.finalValue}% Final Prob.
                  </span>
                </div>

              </div>

              {/* Explainability footnote block */}
              <div className="bg-slate-50 border border-slate-150 p-3 rounded-lg text-[10.5px] leading-relaxed text-slate-500 font-medium">
                🍉 <strong>How this works:</strong> Gradient Boosted Tree models sum the regression leaf weights (y_M) and run a logistic Sigmoid activation: Probability = 1 / (1 + e^-y_M). The attribution elements above display structural Shapley marginal weights computed during tree path routing. Red metrics indicate clinical parameters pushing the patient risk higher, while blue parameters represent beneficial mitigations protecting the client.
              </div>

            </div>
          )}

          {/* Core Panel Display 2: Dynamic Decision PATH visualizer */}
          {expandedSection === 'trees' && riskData && (
            <div className="bg-[#fdfffe] border border-slate-200/80 rounded-xl p-5 shadow-sm flex flex-col gap-4 animate-fadeIn">
              
              <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                  <Network className="w-4 h-4 text-indigo-500" />
                  XGBOOST PARSED GRAPH ENSEMBLE PATHWAY
                </span>

                {/* Outcome selector inside trees */}
                <select
                  value={selectedOutcomeTree}
                  onChange={(e) => setSelectedOutcomeTree(e.target.value as any)}
                  className="bg-white border text-[10px] font-black rounded px-2 py-1 text-slate-700 focus:outline-none"
                >
                  <option value="readmit">Readmission Trees</option>
                  <option value="severity">Severity Trees</option>
                  <option value="emergency">Emergency Trees</option>
                </select>
              </div>

              <div className="flex flex-col gap-4">
                {/* Loop over trees depending on boosting rounds selected */}
                {Array.from({ length: boostingRounds }).map((_, roundIdx) => {
                  const traceItem = selectedOutcomeTree === 'readmit' ? riskData.ensembleTraces.readmit[roundIdx] 
                                    : selectedOutcomeTree === 'severity' ? riskData.ensembleTraces.severity[roundIdx]
                                    : riskData.ensembleTraces.emergency[roundIdx];
                  
                  if (!traceItem) return null;

                  return (
                    <div key={roundIdx} className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-xl flex flex-col gap-2.5">
                      <div className="flex justify-between items-center bg-slate-200/40 p-1 px-2.5 rounded-lg text-[10px] font-serif uppercase select-none">
                        <span className="font-extrabold text-slate-600">Boosting Round Tree #{roundIdx + 1}</span>
                        <span className="font-bold text-slate-500">Contribution weight factor: $\eta \times w_k$ ({learningRate} multiplier)</span>
                      </div>

                      {/* Display the sequential trace splits */}
                      <div className="flex flex-col gap-2">
                        {traceItem.trace.map((step: any, stepIdx: number) => {
                          const valStr = step.value.toFixed ? step.value.toFixed(1) : step.value;
                          const isLeftChoice = step.traversed === 'left';
                          
                          return (
                            <div key={stepIdx} className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs pl-3 border-l-2 border-emerald-500/70 py-1">
                              <div>
                                <span className="font-mono text-slate-400 text-[10px] uppercase font-bold block">Split Step {stepIdx + 1}</span>
                                <span className="font-bold text-slate-800">{step.feature}</span>
                                <span className="text-slate-500 font-semibold ml-1">
                                  (Value: {valStr} vs Threshold: {step.threshold})
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mt-1 sm:mt-0 font-mono">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  isLeftChoice ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                  ➔ {isLeftChoice ? 'TRUE Split path' : 'FALSE Split path'}
                                </span>
                                <span className="text-slate-400 text-[10px]">Leaf change:</span>
                                <span className={`font-extrabold ${step.weight >= 0 ? 'text-red-600' : 'text-blue-600'}`}>
                                  {step.weight >= 0 ? '+' : ''}{(step.weight * learningRate).toFixed(3)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="bg-white border border-slate-150 p-2.5 rounded-lg flex justify-between items-center text-xs font-bold text-slate-600">
                        <span>Round Tree Terminal leaf raw offset:</span>
                        <span className="font-mono text-slate-800 font-extrabold">({traceItem.leafValue >= 0 ? '+' : ''}{traceItem.leafValue.toFixed(2)}) × {learningRate} = { (traceItem.leafValue * learningRate).toFixed(3) } log-odds</span>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* Core Panel Display 3: Gini Importance Gain */}
          {expandedSection === 'importance' && riskData && (
            <div className="bg-[#fdfffe] border border-slate-200/80 rounded-xl p-5 shadow-sm flex flex-col gap-4 animate-fadeIn">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5 text-emerald-600" />
                  MODEL GLOBAL GINI SHANNON-ENTROPY SPLIT IMPORTANCE
                </span>
                <span className="text-[9.5px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded px-1.5 py-0.5 font-mono">
                  Calculated globally
                </span>
              </div>

              {/* Chart of features split gains */}
              <div className="flex flex-col gap-3">
                {riskData.featureImportance.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 w-1/3 truncate">{item.feature}</span>
                    
                    <div className="flex-grow flex items-center gap-3">
                      {/* Bar graph representation */}
                      <div className="flex-grow bg-slate-100 h-3 rounded-full overflow-hidden select-none">
                        <div 
                          className="bg-slate-700 h-full rounded-full"
                          style={{ width: `${item.gain * 2}%` }}
                        />
                      </div>
                      
                      <div className="flex items-center gap-2 font-mono text-[10px] shrink-0 w-[110px] justify-end">
                        <span className="text-slate-650 font-extrabold">Split Gain: {item.gain.toFixed(1)}</span>
                        <span className="text-slate-400 italic">({item.weight} times)</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-amber-50/40 border border-amber-100 p-3 rounded-lg text-[10px] leading-relaxed text-slate-650 flex gap-2">
                <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong>Model Gini Split Importance metric:</strong> displays the cumulative information gain contributed by each clinical parameter during recursive boosting tree constructions. Features matching higher weights indicate parameters utilized most aggressively to partition risk boundaries.
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* Footer HIPAA Warning Block */}
      <div className="bg-[#fdfffe] border border-slate-200/85 p-4 rounded-xl flex gap-3 text-xs leading-relaxed text-slate-600 shadow-sm select-none" id="hl-risk-alert-foot">
        <AlertCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-extrabold text-slate-800 uppercase tracking-widest text-[9px] block">XGBoost Prognostics System Audit Notice</span>
          Predictive Risk monitors act solely as mathematical correlation guides representing typical high-dimensional boosted datasets. Direct diagnostics, critical care code interventions, and discharge instructions require standard, manual clinical reviews from licensed hospital personnel.
        </div>
      </div>

    </div>
  );
}
