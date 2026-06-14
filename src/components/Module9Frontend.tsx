import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ShieldCheck, Lock, Mail, Eye, EyeOff, Sparkles, AlertTriangle, 
  TrendingUp, Users, Heart, Receipt, Plus, Search, Calendar, ChevronRight,
  TrendingDown, FileSpreadsheet, Building, Phone, Clock, FileText, CheckCircle2,
  ListFilter, DollarSign, Activity
} from 'lucide-react';

// ==========================================
// 1. AUTHENTICATION PAGES (Gatekeeper)
// ==========================================
export function ClinicAuth({ onAuthSuccess }: { onAuthSuccess: (user: { email: string; name: string; role: 'DOCTOR' | 'NURSE' | 'ADMINISTRATOR'; spec: string }) => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('dr.jenkins@aegis-health.org');
  const [password, setPassword] = useState('password123');
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<'DOCTOR' | 'NURSE' | 'ADMINISTRATOR'>('DOCTOR');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (isLogin) {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || 'Authentication rejected');

        // Store secure state token
        localStorage.setItem('aegis_token', data.token);
        localStorage.setItem('aegis_user', JSON.stringify(data.user));
        
        onAuthSuccess(data.user);
      } else {
        // Registration simulation
        if (!fullName || !email || !password) {
          throw new Error('All enrollment input criteria is mandatory');
        }
        
        const virtualUser = {
          email,
          name: fullName,
          role: selectedRole,
          spec: selectedRole === 'DOCTOR' ? 'General Medicine' : selectedRole === 'NURSE' ? 'Emergency Medicine' : 'Information Security'
        };

        localStorage.setItem('aegis_token', `v_token_${Date.now()}`);
        localStorage.setItem('aegis_user', JSON.stringify(virtualUser));
        onAuthSuccess(virtualUser);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Fatal authentication fail');
    } finally {
      setLoading(false);
    }
  };

  const setDemoCredentials = (role: 'DOCTOR' | 'NURSE' | 'ADMINISTRATOR') => {
    if (role === 'DOCTOR') {
      setEmail('dr.jenkins@aegis-health.org');
      setPassword('password123');
    } else if (role === 'NURSE') {
      setEmail('nurse.olivia@aegis-health.org');
      setPassword('password123');
    } else {
      setEmail('admin.frank@aegis-health.org');
      setPassword('password123');
    }
    setErrorMsg(null);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50/50">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-100">
        
        {/* Branding Branding */}
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-150 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 uppercase">
            {isLogin ? "Aegis Gatekeeper Login" : "Staff Registration Gate"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Certified Clinical Single-Sign-On Portal (v1.4.2)
          </p>
        </div>

        {/* Demo Fast Selector for QA Reviewers */}
        {isLogin && (
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 text-center">Fast Simulation Personas</span>
            <div className="grid grid-cols-3 gap-1.5">
              <button 
                type="button" 
                onClick={() => setDemoCredentials('DOCTOR')}
                className="px-2 py-1.5 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-[10px] font-bold text-slate-700 hover:text-indigo-600 rounded-lg shadow-sm transition-all text-center"
              >
                Dr. Jenkins
              </button>
              <button 
                type="button" 
                onClick={() => setDemoCredentials('NURSE')}
                className="px-2 py-1.5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-[10px] font-bold text-slate-700 hover:text-emerald-600 rounded-lg shadow-sm transition-all text-center"
              >
                Nurse Zhao
              </button>
              <button 
                type="button" 
                onClick={() => setDemoCredentials('ADMINISTRATOR')}
                className="px-2 py-1.5 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-200 text-[10px] font-bold text-slate-700 hover:text-amber-600 rounded-lg shadow-sm transition-all text-center"
              >
                Miller Ops
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs flex gap-2 items-center animate-shake">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleAuth}>
          
          {!isLogin && (
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Full Staff Name</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Arthur Dent, MD"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs focus:outline-none transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Medical ID E-mail</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                placeholder="e.g. your_id@aegis-health.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Staff Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="Hospital Secure Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl pl-10 pr-10 py-2.5 text-xs focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {!isLogin && (
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Primary Clinical Role Delegation</label>
              <div className="grid grid-cols-3 gap-2">
                {(['DOCTOR', 'NURSE', 'ADMINISTRATOR'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRole(r)}
                    className={`py-2 px-1 rounded-xl border text-[10px] font-extrabold transition-all text-center ${
                      selectedRole === r
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-extrabold uppercase py-3 px-4 rounded-xl shadow-lg shadow-indigo-100 hover:shadow-xl hover:shadow-indigo-200 transition-all text-xs text-center flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-indigo-200 border-t-white rounded-full animate-spin inline-block" />
            ) : (
              isLogin ? "Sign In Securely" : "Register Credentials"
            )}
          </button>
        </form>

        <div className="text-center mt-4">
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setErrorMsg(null);
            }}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-bold transition-all"
          >
            {isLogin ? "Need a new medical security profile? Enlist here." : "Already have access criteria? Login instead."}
          </button>
        </div>

        {/* Regulatory Disclaimer */}
        <div className="border-t border-slate-100 pt-4 text-center">
          <span className="text-[9px] text-slate-400 leading-normal block">
            🔒 Protected by HIPAA compliance encryption. Unauthorized logging attempts are recorded.
          </span>
        </div>
      </div>
    </div>
  );
}


// ==========================================
// 2. HEALTHCARE DASHBOARD (Interactive charts & KPIs)
// ==========================================
export function HospitalDashboard({ appointmentsCount, billsCount, onNavigate }: { appointmentsCount: number; billsCount: number; onNavigate: (tabId: string) => void }) {
  // SVG Custom line chart static state points
  const admissionTrend = [
    { label: "Mon", patients: 12, icu: 3 },
    { label: "Tue", patients: 19, icu: 5 },
    { label: "Wed", patients: 14, icu: 4 },
    { label: "Thu", patients: 23, icu: 7 },
    { label: "Fri", patients: 17, icu: 5 },
    { label: "Sat", patients: 9, icu: 2 },
    { label: "Sun", patients: 11, icu: 3 }
  ];

  return (
    <div className="space-y-6">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1 */}
        <div className="bg-[#fdfffe] border border-slate-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8] block">Hospital Occupancy</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">84.2%</span>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded flex items-center shrink-0">
                <TrendingDown className="w-3 h-3 inline mr-0.5" /> -2.1%
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">118 of 140 active beds</span>
          </div>
          <div className="bg-indigo-50 border border-indigo-100 text-indigo-600 p-3.5 rounded-xl">
            <Building className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#fdfffe] border border-slate-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8] block">Pending Consults</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{appointmentsCount}</span>
              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1 py-0.5 rounded flex items-center shrink-0">
                <Calendar className="w-3 h-3 inline mr-0.5" /> Scheduled
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">Scheduled medical reviews</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 text-emerald-600 p-3.5 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#fdfffe] border border-slate-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8] block">Billing Ledger</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{billsCount} Units</span>
              <span className="text-[10px] font-bold text-[#b45309] bg-amber-50 px-1 py-0.5 rounded flex items-center shrink-0">
                <Receipt className="w-3 h-3 inline mr-0.5" /> Open
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">Outstanding claims processing</span>
          </div>
          <div className="bg-amber-50 border border-amber-100 text-amber-600 p-3.5 rounded-xl">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#fdfffe] border border-slate-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8] block">Clinical Sepsis Alert</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-[#e11d48]">Critical</span>
              <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded flex items-center shrink-0">
                <Activity className="w-3 h-3 inline mr-0.5" /> ICU-301
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">Eleanor Vance vitals alert</span>
          </div>
          <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3.5 rounded-xl">
            <Heart className="w-5 h-5 animate-pulse" />
          </div>
        </div>

      </div>

      {/* Dynamic Graph Visualizer (Pure, crash-proof SVG) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 tracking-tight uppercase">Hospital Admitting Trends</h3>
            <p className="text-xs text-slate-400">Weekly patient traffic indexes and ICU admission ratios</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600">
              <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full inline-block" /> General Ward admissions
            </span>
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-rose-500">
              <span className="w-2.5 h-2.5 bg-rose-500 rounded-full inline-block" /> Critical ICU beds occupied
            </span>
          </div>
        </div>

        {/* Crashproof SVG charts */}
        <div className="h-64 w-full relative pt-4 pb-2">
          <svg className="w-full h-full" viewBox="0 0 700 240" preserveAspectRatio="none">
            {/* Grid Lines */}
            <line x1="0" y1="40" x2="700" y2="40" stroke="#f1f5f9" strokeWidth="1" />
            <line x1="0" y1="100" x2="700" y2="100" stroke="#f1f5f9" strokeWidth="1" />
            <line x1="0" y1="160" x2="700" y2="160" stroke="#f1f5f9" strokeWidth="1" />
            <line x1="0" y1="220" x2="700" y2="220" stroke="#e2e8f0" strokeWidth="1.5" />

            {/* General Ward Line Path */}
            <path
              d="M 50,180 L 150,110 L 250,165 L 350,70 L 450,130 L 550,210 L 650,190"
              fill="none"
              stroke="#4f46e5"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            
            {/* General Ward Area Fill */}
            <path
              d="M 50,180 L 150,110 L 250,165 L 350,70 L 450,130 L 550,210 L 650,190 L 650,220 L 50,220 Z"
              fill="url(#indigo-grad)"
              opacity="0.08"
            />

            {/* ICU Line Path */}
            <path
              d="M 50,210 L 150,180 L 250,200 L 350,160 L 450,180 L 550,215 L 650,210"
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2"
              strokeDasharray="4,4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Circles and Data highlights */}
            <circle cx="350" cy="70" r="5" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx="350" cy="160" r="5" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.5" />

            {/* Defs block */}
            <defs>
              <linearGradient id="indigo-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#ffffff" />
              </linearGradient>
            </defs>
          </svg>

          {/* X Axis Labels */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-between px-6 text-[10px] font-bold text-slate-400">
            {admissionTrend.map((t, idx) => (
              <span key={idx}>{t.label} (G:{t.patients} | I:{t.icu})</span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Quick Actions Panel */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest mb-3">Expedited Portal Controls</h3>
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => onNavigate('appointments')}
              className="p-4 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 hover:border-indigo-200 rounded-xl transition-all text-left"
            >
              <Calendar className="w-5 h-5 text-indigo-600 mb-2" />
              <h4 className="text-xs font-bold text-slate-800">Assign Schedules</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Approve practitioner availability pools</p>
            </button>
            
            <button 
              onClick={() => onNavigate('records')}
              className="p-4 bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100 hover:border-emerald-200 rounded-xl transition-all text-left"
            >
              <FileText className="w-5 h-5 text-emerald-600 mb-2" />
              <h4 className="text-xs font-bold text-slate-800">Examine Records</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Author diagnostic charts & SOAP transcripts</p>
            </button>
          </div>
        </div>

        {/* Clinical Health Advisory System Info */}
        <div className="bg-[#fdfffe] border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5 mb-2.5">
              <Sparkles className="w-4 h-4 text-indigo-600" /> Auto-Diagnostic Advisor
            </h3>
            <p className="text-xs leading-relaxed text-slate-500">
              The real-time inpatient ICU telemetry signals reveal critical sepsis indicator triggers (SOFA & MEWS index) for bedside beds. Always review active clinical pipelines under role-authorized credentials.
            </p>
          </div>
          <div className="mt-4 border-t border-slate-100/80 pt-3 flex items-center justify-between text-[10px] font-medium text-slate-400">
            <span>Security context: TLS_AES_256_GCM_SHA384</span>
            <span className="text-indigo-600 font-bold bg-indigo-50/60 px-2 py-0.5 rounded">ONLINE</span>
          </div>
        </div>

      </div>

    </div>
  );
}


// ==========================================
// 3. PATIENTS DIRECTORY (Medical Profiles)
// ==========================================
export function PatientsDirectory({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'OBSERVATION' | 'STABLE'>('ALL');

  // Hardcoded patient database mapping (Matches core data)
  const patientsList = [
    { id: 'PAT-001', name: 'Arthur Dent', age: 42, gender: 'Male', bloodType: 'O-Negative', status: 'OBSERVATION', bed: 'ICU-Bed-04', spec: 'Severe High-bp spikes', readmissionRisk: 'HIGH' },
    { id: 'PAT-002', name: 'Tricia McMillan', age: 29, gender: 'Female', bloodType: 'A-Positive', status: 'STABLE', bed: 'Gen-102', spec: 'Acute Appendectomy post-op', readmissionRisk: 'LOW' },
    { id: 'PAT-003', name: 'Eleanor Vance', age: 67, gender: 'Female', bloodType: 'AB-Negative', status: 'CRITICAL', bed: 'ICU-Bed-09', spec: 'Cardiac troponin monitoring', readmissionRisk: 'HIGH' },
    { id: 'PAT-004', name: 'Ford Prefect', age: 38, gender: 'Other', bloodType: 'B-Positive', status: 'STABLE', bed: 'Gen-211', spec: 'Amnesia post dehydration', readmissionRisk: 'MEDIUM' },
    { id: 'PAT-005', name: 'Zaphod Beeblebrox', age: 45, gender: 'Male', bloodType: 'O-Positive', status: 'STABLE', bed: 'Gen-204', spec: 'Splitting cerebral assessment', readmissionRisk: 'LOW' }
  ];

  const filtered = patientsList.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSeverity = severityFilter === 'ALL' || p.status === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight">Protected Hospital Inpatient Directory</h2>
          <p className="text-xs text-slate-400">Search secure EHR records and diagnostic severity levels</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'CRITICAL', 'OBSERVATION', 'STABLE'] as const).map(lev => (
            <button
              key={lev}
              onClick={() => {
                setSeverityFilter(lev);
                onLogAction("patient_filters_adjusted", "SUCCESS", `Patient review criteria structured to limit patients of level: ${lev}`);
              }}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                severityFilter === lev 
                  ? 'bg-slate-900 border border-slate-950 text-white' 
                  : 'text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {lev}
            </button>
          ))}
        </div>
      </div>

      {/* Roster Controls */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Lookup patient identity by health reference or unique PAT-ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-50/80 border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none transition-all"
        />
      </div>

      {/* Roster lists grids */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(p => (
          <div 
            key={p.id}
            className="border border-slate-100 hover:border-indigo-200 rounded-xl p-4.5 bg-slate-50/30 hover:bg-indigo-50/5 hover:-translate-y-0.5 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{p.name}</h4>
                  <span className="text-[10px] text-slate-400 font-mono font-bold block">{p.id}</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                  p.status === 'CRITICAL' ? 'bg-rose-50 border border-rose-100 text-rose-600 animate-pulse' :
                  p.status === 'OBSERVATION' ? 'bg-amber-50 border border-amber-100 text-amber-600' :
                  'bg-emerald-50 border border-emerald-100 text-emerald-600'
                }`}>
                  {p.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-y-2 gap-x-1.5 py-2.5 border-t border-b border-dashed border-slate-200 text-[10px] text-slate-500 font-medium">
                <div>Age: <strong className="text-slate-800 font-bold">{p.age} Yrs</strong></div>
                <div>Gender: <strong className="text-slate-800 font-bold">{p.gender}</strong></div>
                <div>Blood Group: <strong className="text-slate-800 font-bold">{p.bloodType}</strong></div>
                <div>Risk Index: <strong className={`font-extrabold ${p.readmissionRisk === 'HIGH' ? 'text-rose-500' : 'text-slate-700'}`}>{p.readmissionRisk}</strong></div>
              </div>

              <div className="mt-3">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Admitting Condition</span>
                <span className="text-xs text-slate-700 font-semibold block mt-1">{p.spec}</span>
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-slate-100/80 flex items-center justify-between text-[11px]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{p.bed}</span>
              <button 
                onClick={() => {
                  onLogAction("patient_dossier_expanded", "SUCCESS", `Opened full record audit details of ${p.name} for care alignment verification.`);
                }}
                className="text-indigo-600 hover:text-indigo-800 font-bold transition-all flex items-center gap-1 focus:outline-none"
              >
                Inspect EHR <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full py-10 text-center text-slate-400 text-xs">
            No inpatient records matched the search filters.
          </div>
        )}
      </div>
    </div>
  );
}


// ==========================================
// 4. DOCTORS DIRECTORY (Clinician Directory)
// ==========================================
export function DoctorsDirectory() {
  const { data: doctorsList = [] } = useQuery<any[]>({
    queryKey: ['doctors'],
    queryFn: async () => {
      const res = await fetch('/api/v1/doctors');
      if (!res.ok) throw new Error('Could not pull doctor roster');
      return res.json();
    }
  });

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 space-y-4">
      <div>
        <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight">Certified Professional Directory</h2>
        <p className="text-xs text-slate-400">Available clinicians, pediatricians, cardios, and specialized trauma squads</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {doctorsList.map((doc: any) => (
          <div 
            key={doc.id}
            className="border border-slate-200/80 rounded-xl p-4 bg-slate-50/40 hover:bg-slate-50 transition-all flex flex-col md:flex-row justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                  DOC-{doc.id}
                </div>
                {doc.is_active ? (
                  <span className="flex items-center gap-1 text-[9px] text-emerald-600 font-extrabold bg-emerald-50 px-1.5 py-0.5 rounded">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" /> ACTIVE
                  </span>
                ) : (
                  <span className="text-[9px] text-slate-400 font-extrabold bg-slate-100 px-1.5 py-0.5 rounded">
                    OUT-OF-OFFICE
                  </span>
                )}
              </div>
              <h3 className="text-xs font-bold text-slate-800">{doc.name}</h3>
              <p className="text-[11px] font-semibold text-indigo-700">{doc.specialization} — {doc.department}</p>
              
              <div className="pt-2 text-[10px] text-slate-400 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-slate-400" />
                  <span>{doc.email}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>{doc.phone}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-row md:flex-col justify-end items-end gap-2 shrink-0 border-t md:border-t-0 border-dashed border-slate-100 pt-2.5 md:pt-0">
              <span className="text-[10px] text-slate-400 block font-mono font-medium">Duty status pager: OK</span>
              <button 
                disabled={!doc.is_active}
                onClick={() => alert(`Broadcasting secure pager message prompt to ${doc.name}`)}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-extrabold uppercase rounded-lg text-[9px] tracking-wide transition-all focus:outline-none"
              >
                Page Clinician
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


// ==========================================
// 5. APPOINTMENTS SCHEDULER (React Query + API)
// ==========================================
export function AppointmentsIntegrated({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  const queryClient = useQueryClient();
  const [patientName, setPatientName] = useState('');
  const [doctorId, setDoctorId] = useState('1');
  const [bookingDate, setBookingDate] = useState('2026-06-17');
  const [bookingTime, setBookingTime] = useState('10:00');
  const [reason, setReason] = useState('Cardiovascular standard follow-up');
  
  // React Query appointments pull
  const { data: appointmentsList = [], isLoading, error } = useQuery<any[]>({
    queryKey: ['appointments'],
    queryFn: async () => {
      const res = await fetch('/api/v1/doctors/appointments');
      if (!res.ok) throw new Error('Could not pull current scheduled consults');
      return res.json();
    }
  });

  // Doctor list for dropdown
  const { data: doctorsList = [] } = useQuery<any[]>({
    queryKey: ['doctors'],
    queryFn: async () => {
      const res = await fetch('/api/v1/doctors');
      return res.json();
    }
  });

  // React Query booking mutation
  const bookMutation = useMutation({
    mutationFn: async (newAppt: any) => {
      const res = await fetch('/api/v1/doctors/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAppt)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Server error organizing schedule');
      }
      return res.json();
    },
    onSuccess: (data) => {
      onLogAction("appointment_scheduled", "SUCCESS", `Arranged professional review booking index ${data.id} for Patient ${data.patient_name}`);
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setPatientName('');
      setReason('');
    }
  });

  // React Query cancellation mutation
  const cancelMutation = useMutation({
    mutationFn: async (apptId: number) => {
      const res = await fetch(`/api/v1/doctors/appointments/${apptId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Cancellation rejected');
      return res.json();
    },
    onSuccess: () => {
      onLogAction("appointment_cancelled", "SUCCESS", `Successfully cancelled selected patient medical review session.`);
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
    }
  });

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName) return;

    bookMutation.mutate({
      doctor_id: Number(doctorId),
      patient_name: patientName,
      start_time: `${bookingDate}T${bookingTime}:00`,
      end_time: `${bookingDate}T${bookingTime.split(":")[0]}:45:00`,
      reason,
      notes: 'Arranged via integrated module 9 React query portal.'
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Form panel */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 space-y-4">
        <div>
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-indigo-600" /> Dispatch New Booking
          </h2>
          <p className="text-[11px] text-slate-400">Commit new patient clinical session into scheduling queue</p>
        </div>

        <form onSubmit={handleBookingSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Target Patient Name</label>
            <input
              type="text"
              placeholder="Full inpatient name"
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-medium"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Assigned Clinician</label>
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-medium text-slate-700"
            >
              {doctorsList.map((d: any) => (
                <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Date</label>
              <input
                type="date"
                required
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:border-indigo-500 font-medium text-slate-600"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Time</label>
              <input
                type="time"
                required
                value={bookingTime}
                onChange={(e) => setBookingTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:border-indigo-500 font-medium text-slate-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Admitting Reason Description</label>
            <textarea
              placeholder="Consultation reason parameters..."
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-medium resize-none"
            />
          </div>

          {bookMutation.isError && (
            <div className="text-[10px] text-rose-600 font-semibold bg-rose-50/60 p-2 rounded-lg leading-normal">
              Error Booking: {bookMutation.error?.message}
            </div>
          )}

          <button
            type="submit"
            disabled={bookMutation.isPending}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-extrabold uppercase py-2.5 rounded-xl text-[10px] tracking-wider transition-all shadow-md shadow-indigo-100"
          >
            {bookMutation.isPending ? "Validating queue..." : "Confirm & Register Schedule"}
          </button>
        </form>
      </div>

      {/* Roster list */}
      <div className="col-span-2 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 space-y-4">
        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
          <div>
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-widest">Active Consultation Roster</h2>
            <p className="text-[11px] text-slate-400">Live API updates managed via React Query hook state caching</p>
          </div>
          <button 
            onClick={() => queryClient.invalidateQueries({ queryKey: ['appointments'] })}
            className="p-1 px-2 hover:bg-slate-100 border border-slate-200 rounded text-[9px] font-extrabold text-slate-500 uppercase transition-all"
          >
            Sync Now
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-slate-400 text-xs">
            <span className="w-5 h-5 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin inline-block mr-2 align-middle" />
            Loading active clinic schedules...
          </div>
        ) : error ? (
          <div className="p-4 bg-rose-50 text-rose-700 text-xs rounded-xl text-center">
            Failed fetching calendar databases. Run backend health check logic.
          </div>
        ) : (
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {appointmentsList.map((appt: any) => (
              <div 
                key={appt.id}
                className="p-3.5 border border-slate-200/60 hover:border-slate-350 rounded-xl bg-slate-50/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-extrabold text-xs text-slate-800">{appt.patient_name}</span>
                    <span className="text-[9px] font-bold text-[#475569] bg-slate-100 px-1.5 py-0.5 rounded">
                      Id: {appt.id}
                    </span>
                    <span className={`px-2 py-0.2 rounded text-[9px] font-extrabold ${
                      appt.status === 'Completed' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                      appt.status === 'Cancelled' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                      'bg-indigo-50 text-indigo-600 border border-indigo-100'
                    }`}>
                      {appt.status}
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold text-indigo-700">Practitioner: {appt.doctor_name}</p>
                  <p className="text-xs text-slate-500 mt-1">{appt.reason}</p>
                  
                  <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-2 font-mono">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {appt.start_time.split("T")[0]}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {appt.start_time.split("T")[1]?.slice(0, 5) || appt.start_time}
                    </span>
                  </div>
                </div>

                {appt.status === 'Scheduled' && (
                  <button
                    onClick={() => cancelMutation.mutate(appt.id)}
                    className="px-2.5 py-1 text-[9px] font-extrabold uppercase hover:bg-rose-50 border border-red-200 hover:border-red-300 text-rose-600 rounded-lg transition-all self-end sm:self-center"
                  >
                    Cancel Slot
                  </button>
                )}
              </div>
            ))}

            {appointmentsList.length === 0 && (
              <div className="text-center py-12 text-slate-400 text-xs">
                No scheduled consulting sessions today. Registered appointments go here.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
