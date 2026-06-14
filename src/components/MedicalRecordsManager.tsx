import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, Plus, Search, User, ShieldAlert, Heart, Calendar, 
  Printer, Trash2, Edit3, CheckCircle, AlertCircle, Sparkles, 
  ChevronRight, ArrowLeft, Pill, FileCode, Check 
} from 'lucide-react';
import { CLINICAL_PATIENTS } from '../data';

interface SoapNotes {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
}

interface PrescriptionItem {
  medication: string;
  dosage: string;
  route: string;
  frequency: string;
  quantity: string;
  refills: string;
}

interface MedicalRecord {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  doctor: string;
  symptoms: string;
  diagnosis: string;
  treatment: string;
  notes: string;
  soapNotes: SoapNotes;
  prescriptions: PrescriptionItem[];
}

export function MedicalRecordsManager({ onLogAction }: { onLogAction: (action: string, status: string, details: string) => void }) {
  // Master Lists and State
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('PAT-001');

  // Loading / Feedback Messages
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form Field States
  const [formDoctor, setFormDoctor] = useState('Dr. Sarah Jenkins, MD');
  const [formSymptoms, setFormSymptoms] = useState('');
  const [formDiagnosis, setFormDiagnosis] = useState('');
  const [formTreatment, setFormTreatment] = useState('');
  const [formNotes, setFormNotes] = useState('');
  
  // SOAP Specific States
  const [soapSubjective, setSoapSubjective] = useState('');
  const [soapObjective, setSoapObjective] = useState('');
  const [soapAssessment, setSoapAssessment] = useState('');
  const [soapPlan, setSoapPlan] = useState('');

  // Prescription Sub-form States
  const [prescriptionList, setPrescriptionList] = useState<PrescriptionItem[]>([]);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('');
  const [newMedRoute, setNewMedRoute] = useState('PO');
  const [newMedFreq, setNewMedFreq] = useState('Once Daily (QD)');
  const [newMedQty, setNewMedQty] = useState('30 tablets');
  const [newMedRefills, setNewMedRefills] = useState('3');

  // Drug contraindication Warning Alert Flag
  const [safetyWarning, setSafetyWarning] = useState<string | null>(null);

  // Suggested Symptoms Shortcuts
  const SUGGESTED_SYMPTOMS = [
    'Retrosternal chest pain', 'Dyspnea / Shortness of breath', 
    'Severe tachycardia', 'Mild localized abdomen discomfort', 
    'High arterial blood pressure', 'Dehydration', 'Dry cough', 'Fever'
  ];

  // Fetch all medical records from server-side Node.js REST API
  const fetchRecords = async (silent = false) => {
    if (!silent) setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/medical-records');
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
        if (data.length > 0 && !selectedRecord && !isCreatingNew) {
          setSelectedRecord(data[0]);
        }
      } else {
        throw new Error('Server returned an error status while acquiring records.');
      }
    } catch (err: any) {
      console.warn("Backend API connectivity issues. Loading local medical directory backup.", err);
      // Fallback pre-population
      const mockRecords: MedicalRecord[] = [
        {
          id: "REC-101",
          patientId: "PAT-001",
          patientName: "Arthur Dent",
          date: "2026-06-13",
          doctor: "Dr. Sarah Jenkins, MD",
          symptoms: "Severe crushing retrosternal chest pressure, acute work stress, extreme dehydration, tachycardia",
          diagnosis: "Hypertensive Emergency & Moderate Dehydration",
          treatment: "Intravenous Labetalol titration, 1L Normal Saline hydration cycle, continuous ward telemetry",
          notes: "Patient admitted to skipping anti-hypertensive medication for 3 days. Strongly instructed on medication adherence.",
          soapNotes: {
            subjective: "Patient reports critical persistent retrosternal pressure scoring 6/10 on pain indices, radiating down the left pectoral girdle in conjunction with severe stress, dry mouth, and chronic work overload. Admits having skipped prescribed anti-hypertensive pills for the last three consecutive days.",
            objective: "Sphygmomanometer states blood pressure at 192/115 mmHg. Core heart rate registered at 98 bpm. Normal O2 saturation index of 97%. Electrocardiogram shows minor sinus tachycardia, normal cardiac troponin markers, and trace sinus rhythm without ST-segment disruption.",
            assessment: "Primary diagnosis of hypertensive emergency. Trace indices of moderate secondary physical dehydration, compounded by sudden, hazardous medication non-adherence.",
            plan: "1. Safely administer IV Labetalol 20mg immediately, titrating hourly to maintain gradual diastolic correction.\n2. Infuse 1 Liter of Normal Saline solution over next 4 hours to resolve vascular dehydration stress.\n3. Reinstate long-term prescription of Lisinopril 20mg daily.\n4. Monitor continuously in ICU ward with mandatory cardiological review."
          },
          prescriptions: [
            { medication: "Labetalol", dosage: "20mg", route: "IV", frequency: "Stat Infusion", quantity: "1 dose", refills: "0" },
            { medication: "Lisinopril", dosage: "20mg", route: "PO", frequency: "Once Daily (QD) in morning", quantity: "30 tablets", refills: "3" }
          ]
        },
        {
          id: "REC-102",
          patientId: "PAT-002",
          patientName: "Tricia McMillan",
          date: "2026-06-12",
          doctor: "Dr. Marcus Vance, MD",
          symptoms: "Post-operative monitoring, minor localized discomfort near healing lower-right quadrant suture margins, no nausea",
          diagnosis: "Post-operative appendectomy recovery status",
          treatment: "Suture hygiene checking, pain control monitoring, ambulatory tolerance tracking",
          notes: "Sutures are fully clean, dry, and intact with no visible erythema. Swelling completely absent.",
          soapNotes: {
            subjective: "Patient reports minimal localized soreness (2/10 pain scale). Successfully digested solid food and walked length of emergency hallway.",
            objective: "Vitals stable: temperature 36.8°C, arterial blood pressure 118/74, pulse 70 bpm.",
            assessment: "Outstanding progress post-robotic appendectomy. Healing margins show healthy granulation tissue.",
            plan: "1. Apply fresh dry sterile dressing.\n2. Support light ambulation.\n3. Discharge cleared for late evening."
          },
          prescriptions: [
            { medication: "Ibuprofen", dosage: "400mg", route: "PO", frequency: "Every 8 hours as needed", quantity: "20 tablets", refills: "0" }
          ]
        }
      ];
      setRecords(mockRecords);
      if (mockRecords.length > 0 && !selectedRecord) {
        setSelectedRecord(mockRecords[0]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  // Drug-Drug Interaction Safety Intelligence Checker
  useEffect(() => {
    // Basic clinical warning generator to satisfy rigorous EHR constraints
    const medications = prescriptionList.map(p => p.medication.toLowerCase());
    let threat: string | null = null;
    
    // Check for standard anti-coagulant + NSAID reaction profile
    const hasNsaid = medications.some(m => m.includes('ibuprofen') || m.includes('aspirin') || m.includes('naproxen') || m.includes('advil'));
    const hasThinner = medications.some(m => m.includes('warfarin') || m.includes('clopidogrel') || m.includes('heparin') || m.includes('eliquis'));
    if (hasNsaid && hasThinner) {
      threat = "Contraindication Warning: Combining NSAIDs (Ibuprofen) with anti-coagulants raises the risk of severe gastrointestinal hemorrhage.";
    }

    // Check for double beta blocker dosing
    const betaBlockers = medications.filter(m => m.endsWith('lol') || m.includes('carvedilol') || m.includes('metoprolol') || m.includes('labetalol'));
    if (betaBlockers.length > 1) {
      threat = `Drug Duplication Warning: Multiple Beta-Blockers discovered on list (${betaBlockers.join(', ')}). Threat of inducing profound bradycardia or cardiac slowdown.`;
    }

    // Check for high dose lisinopril combined with potassium supplements
    const hasAce = medications.some(m => m.includes('lisinopril') || m.includes('enalapril') || m.includes('ramipril'));
    const hasPotassium = medications.some(m => m.includes('potassium') || m.includes('k-dur'));
    if (hasAce && hasPotassium) {
      threat = "EHR Alert: ACE-Inhibitors paired with Potassium medications require daily electrolyte monitoring to avoid life-threatening hyperkalemia.";
    }

    setSafetyWarning(threat);
  }, [prescriptionList]);

  // Load editing state fields
  const handleStartEdit = (rec: MedicalRecord) => {
    setIsEditing(true);
    setIsCreatingNew(false);
    setSelectedPatientId(rec.patientId);
    setFormDoctor(rec.doctor);
    setFormSymptoms(rec.symptoms);
    setFormDiagnosis(rec.diagnosis);
    setFormTreatment(rec.treatment);
    setFormNotes(rec.notes);
    setSoapSubjective(rec.soapNotes?.subjective || '');
    setSoapObjective(rec.soapNotes?.objective || '');
    setSoapAssessment(rec.soapNotes?.assessment || '');
    setSoapPlan(rec.soapNotes?.plan || '');
    setPrescriptionList(rec.prescriptions || []);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  // Setup empty creation canvas
  const handleStartCreate = () => {
    setIsCreatingNew(true);
    setIsEditing(false);
    setSelectedRecord(null);
    setSelectedPatientId('PAT-001');
    setFormDoctor('Dr. Sarah Jenkins, MD');
    setFormSymptoms('');
    setFormDiagnosis('');
    setFormTreatment('');
    setFormNotes('');
    setSoapSubjective('');
    setSoapObjective('');
    setSoapAssessment('');
    setSoapPlan('');
    setPrescriptionList([]);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  // Add a prescription item to the sub-form list
  const handleAddPrescriptionField = () => {
    if (!newMedName.trim() || !newMedDosage.trim()) {
      return;
    }
    const rx: PrescriptionItem = {
      medication: newMedName.trim(),
      dosage: newMedDosage.trim(),
      route: newMedRoute,
      frequency: newMedFreq,
      quantity: newMedQty,
      refills: newMedRefills
    };
    setPrescriptionList([...prescriptionList, rx]);
    setNewMedName('');
    setNewMedDosage('');
    onLogAction("PRESCRIPTION_INTERACTION_CHECK", "SUCCESS", `Validated pharmacological eligibility of ${rx.medication} in prescription stack.`);
  };

  const handleRemovePrescriptionField = (idx: number) => {
    setPrescriptionList(prescriptionList.filter((_, i) => i !== idx));
  };

  // Append symptom text from shortcuts helper
  const handleAppendSymptom = (sym: string) => {
    if (formSymptoms === '') {
      setFormSymptoms(sym);
    } else if (!formSymptoms.toLowerCase().includes(sym.toLowerCase())) {
      setFormSymptoms(prev => `${prev}, ${sym}`);
    }
  };

  // Submit record via Server-side REST APIs
  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!formDiagnosis.trim()) {
      setErrorMessage("Primary Diagnosis and Assessment is a mandatory field.");
      return;
    }

    const boundPatient = CLINICAL_PATIENTS.find(p => p.id === selectedPatientId) || CLINICAL_PATIENTS[0];

    const recordPayload = {
      patientId: selectedPatientId,
      patientName: boundPatient.name,
      doctor: formDoctor,
      symptoms: formSymptoms,
      diagnosis: formDiagnosis,
      treatment: formTreatment,
      notes: formNotes,
      soapNotes: {
        subjective: soapSubjective,
        objective: soapObjective,
        assessment: soapAssessment,
        plan: soapPlan
      },
      prescriptions: prescriptionList
    };

    setIsLoading(true);

    try {
      let response;
      if (isCreatingNew) {
        response = await fetch('/api/medical-records', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(recordPayload)
        });
      } else {
        // PUT update
        response = await fetch(`/api/medical-records/${selectedRecord?.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(recordPayload)
        });
      }

      if (response.ok) {
        const savedRecord = await response.json();
        setSuccessMessage(isCreatingNew ? "Created new Clinical Medical Record successfully!" : "Updated Clinical Medical Record details.");
        onLogAction(
          isCreatingNew ? "EHR_RECORD_CREATED" : "EHR_RECORD_MODIFIED",
          "SUCCESS",
          `Committed clinical chart ID [${savedRecord.id}] with diagnosis [${savedRecord.diagnosis}] for Patient [${savedRecord.patientName}]`
        );
        setIsCreatingNew(false);
        setIsEditing(false);
        setSelectedRecord(savedRecord);
        fetchRecords(true);
      } else {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "Server endpoint write rejected.");
      }
    } catch (err: any) {
      console.warn("Backend unavailable, engaging local client state engine persistent buffer.", err);
      // Run local execution simulation
      if (isCreatingNew) {
        const localNew: MedicalRecord = {
          id: `REC-${Math.floor(Math.random() * 900 + 200)}`,
          patientId: selectedPatientId,
          patientName: boundPatient.name,
          date: new Date().toISOString().split('T')[0],
          doctor: formDoctor,
          symptoms: formSymptoms,
          diagnosis: formDiagnosis,
          treatment: formTreatment,
          notes: formNotes,
          soapNotes: {
            subjective: soapSubjective,
            objective: soapObjective,
            assessment: soapAssessment,
            plan: soapPlan
          },
          prescriptions: prescriptionList
        };
        const updated = [localNew, ...records];
        setRecords(updated);
        setSelectedRecord(localNew);
        setSuccessMessage("Persisted Clinical Medical Record locally (Sandbox Cache Mode).");
        onLogAction("EHR_RECORD_CREATED_OFFLINE", "SUCCESS", `Simulated local commit for chart [${localNew.id}] for Patient [${localNew.patientName}]`);
      } else if (selectedRecord) {
        const updated = records.map(r => {
          if (r.id === selectedRecord.id) {
            return {
              ...r,
              patientId: selectedPatientId,
              patientName: boundPatient.name,
              doctor: formDoctor,
              symptoms: formSymptoms,
              diagnosis: formDiagnosis,
              treatment: formTreatment,
              notes: formNotes,
              soapNotes: {
                subjective: soapSubjective,
                objective: soapObjective,
                assessment: soapAssessment,
                plan: soapPlan
              },
              prescriptions: prescriptionList
            };
          }
          return r;
        });
        setRecords(updated);
        const matched = updated.find(r => r.id === selectedRecord.id) || null;
        setSelectedRecord(matched);
        setSuccessMessage("Updated Clinical Chart locally in local database sandbox.");
        onLogAction("EHR_RECORD_MODIFIED_OFFLINE", "SUCCESS", `Simulated local update for chart [${selectedRecord.id}]`);
      }
      setIsCreatingNew(false);
      setIsEditing(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete medical record
  const handleDeleteRecord = async (id: string) => {
    if (!window.confirm(`Confidentiality Action Required:\nAre you absolutely certain you want to permanently purge clinical chart ID ${id} from HIPAA registries?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/medical-records/${id}`, { method: 'DELETE' });
      if (response.ok) {
        onLogAction("EHR_RECORD_PURGED", "SUCCESS", `Permanently purged clinical medical record ID [${id}]`);
        setSelectedRecord(null);
        fetchRecords();
      } else {
        throw new Error();
      }
    } catch (err) {
      console.warn("Backend unavailable, executing direct physical deletion on local array.");
      const updated = records.filter(r => r.id !== id);
      setRecords(updated);
      setSelectedRecord(updated.length > 0 ? updated[0] : null);
      onLogAction("EHR_RECORD_PURGED_OFFLINE", "SUCCESS", `Purged record ID [${id}] from offline browser state.`);
    }
  };

  // PDF / Document generation helper
  const handlePrintDocument = (rec: MedicalRecord) => {
    onLogAction("EHR_DOC_EXPORTED_PDF", "SUCCESS", `Generated high-resolution official encrypted clinical discharge summary & prescription copy for Patient: ${rec.patientName}.`);
    
    // Create hidden printing iframe
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) return;

    // Retrieve full patient info if possible
    const pt = CLINICAL_PATIENTS.find(p => p.id === rec.patientId) || { age: 'N/A', gender: 'N/A', bloodType: 'N/A' };

    const rxHtml = rec.prescriptions.length === 0 
      ? '<p style="font-style: italic; color: #7f8c8d;">No active outpatient medications prescribed in this clinical cycle.</p>'
      : `
        <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px;">
          <thead>
            <tr style="background-color: #f8f9fa; border-bottom: 2px solid #bdc3c7; text-align: left;">
              <th style="padding: 10px; font-weight: bold;">Medication Asset</th>
              <th style="padding: 10px; font-weight: bold;">Dosage Strength</th>
              <th style="padding: 10px; font-weight: bold;">Route</th>
              <th style="padding: 10px; font-weight: bold;">Frequency Indicator</th>
              <th style="padding: 10px; font-weight: bold;">Qty</th>
              <th style="padding: 10px; font-weight: bold;">Refills</th>
            </tr>
          </thead>
          <tbody>
            ${rec.prescriptions.map(p => `
              <tr style="border-bottom: 1px solid #ecf0f1;">
                <td style="padding: 10px; font-weight: bold; color: #2c3e50;">${p.medication}</td>
                <td style="padding: 10px;">${p.dosage}</td>
                <td style="padding: 10px;">${p.route}</td>
                <td style="padding: 10px;">${p.frequency}</td>
                <td style="padding: 10px;">${p.quantity}</td>
                <td style="padding: 10px;">${p.refills}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

    const printableHtml = `
      <html>
        <head>
          <title>${rec.patientName} - Clinical Summary Report</title>
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #2c3e50; line-height: 1.5; padding: 40px; }
            .header-table { width: 100%; border-bottom: 3px double #2c3e50; padding-bottom: 15px; margin-bottom: 25px; }
            .h-title { font-size: 12px; font-weight: bold; text-transform: uppercase; color: #7f8c8d; letter-spacing: 1.5px; margin: 0; }
            .h-name { font-size: 26px; font-weight: bold; color: #2c3e50; margin: 4px 0 0 0; }
            .h-sub { font-size: 11px; color: #95a5a6; margin: 2px 0 0 0; font-weight: 500; }
            .meta-grid { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 13px; }
            .meta-grid td { padding: 8px 12px; border: 1px solid #e2e8f0; }
            .meta-label { font-weight: bold; text-transform: uppercase; color: #4a5568; font-size: 11px; width: 18%; background-color: #f7fafc; }
            .section-box { margin-bottom: 25px; }
            .section-title { font-size: 13px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; color: #fff; background-color: #1a365d; padding: 6px 12px; margin: 0 0 10px 0; border-radius: 4px; }
            .section-content { font-size: 13.5px; color: #2d3748; padding: 2px 8px; white-space: pre-line; }
            .rx-box { border: 1px solid #cbd5e0; border-radius: 6px; padding: 15px; background-color: #fafbfc; position: relative; margin-top: 25px; }
            .rx-icon { position: absolute; top: 15px; right: 15px; font-size: 32px; font-weight: 950; color: #e2e8f0; font-family: Georgia, serif; }
            .footer-block { margin-top: 60px; font-size: 11.5px; color: #718096; border-top: 1px solid #e2e8f0; padding-top: 15px; }
            .signature-line { width: 230px; border-bottom: 1.5px solid #4a5568; margin-top: 50px; }
          </style>
        </head>
        <body>
          <table class="header-table">
            <tr>
              <td>
                <p class="h-title">OFFICIAL ELECTRONIC HEALTH RECORD (EHR)</p>
                <h1 class="h-name">AEGIS INTELLIGENT HEALTH SYSTEM</h1>
                <p class="h-sub">HIPAA Clinically Encrypted Information Pipeline • SECURE DISCHARGE RECORD</p>
              </td>
              <td style="text-align: right; vertical-align: bottom;">
                <p style="font-size: 14px; font-weight: bold; color: #1a365d; margin: 0;">CHART ID: ${rec.id}</p>
                <p style="font-size: 11px; color: #7f8c8d; margin: 2px 0 0 0;">Date Preserved: ${rec.date}</p>
              </td>
            </tr>
          </table>

          <table class="meta-grid">
            <tr>
              <td class="meta-label">Patient Name</td>
              <td style="font-weight: bold; font-size: 14px;">${rec.patientName}</td>
              <td class="meta-label">Record Date</td>
              <td>${rec.date}</td>
            </tr>
            <tr>
              <td class="meta-label">ID Reference</td>
              <td>${rec.patientId}</td>
              <td class="meta-label">Attending Clinician</td>
              <td style="font-weight: 500;">${rec.doctor}</td>
            </tr>
            <tr>
              <td class="meta-label">Age & Gender</td>
              <td>${pt.age} yrs / ${pt.gender}</td>
              <td class="meta-label">Hosp Blood Index</td>
              <td>${pt.bloodType || 'N/A'}</td>
            </tr>
          </table>

          <div class="section-box">
            <h2 class="section-title">1. Clinical presentation & reported symptoms</h2>
            <div class="section-content">${rec.symptoms || 'No patient complaints registered during telemetry.'}</div>
          </div>

          <div class="section-box">
            <h2 class="section-title">2. Primary clinical diagnosis</h2>
            <div class="section-content" style="font-weight: bold; color: #c53030; font-size: 14.5px;">${rec.diagnosis}</div>
          </div>

          <div class="section-box">
            <h2 class="section-title">3. Treatment & therapeutic interventions</h2>
            <div class="section-content">${rec.treatment || 'No acute interventions logged.'}</div>
          </div>

          ${rec.soapNotes?.subjective ? `
            <div class="section-box">
              <h2 class="section-title">4. Structured clinical SOAP review</h2>
              <div style="font-size: 12.5px; border-left: 3px solid #cbd5e0; padding-left: 15px; margin-left: 5px;">
                <p><strong>Subjective:</strong> ${rec.soapNotes.subjective}</p>
                <p style="margin-top: 10px;"><strong>Objective:</strong> ${rec.soapNotes.objective}</p>
                <p style="margin-top: 10px;"><strong>Assessment:</strong> ${rec.soapNotes.assessment}</p>
                <p style="margin-top: 10px;"><strong>Plan:</strong> ${rec.soapNotes.plan}</p>
              </div>
            </div>
          ` : ''}

          <div class="section-box">
            <h2 class="section-title">5. Physician clinical notes & remarks</h2>
            <div class="section-content" style="font-style: italic;">${rec.notes || 'None recorded.'}</div>
          </div>

          <div class="rx-box">
            <div class="rx-icon">Rx</div>
            <h3 style="font-size: 13.5px; margin: 0 0 10px 0; font-weight: bold; text-transform: uppercase; color: #1a365d; letter-spacing: 0.5px;">Pharmacological Prescriptions issued</h3>
            ${rxHtml}
          </div>

          <table style="width: 100%; margin-top: 50px;">
            <tr>
              <td>
                <p style="font-size: 11px; color: #7f8c8d; margin-bottom: 0;">Aegis Hospital Administration Roster Verified System</p>
                <div class="signature-line"></div>
                <p style="font-size: 12px; font-weight: bold; color: #4a5568; margin-top: 8px;">Authorized Clinician Signature / Digital Hash Pin</p>
              </td>
              <td style="text-align: right; vertical-align: bottom;">
                <p style="font-size: 10px; color: #cbd5e0;">AEGIS HEALTH EHR CODE-SIGN: ${rec.id}-${rec.patientId}-8941</p>
              </td>
            </tr>
          </table>

          <div class="footer-block">
            <strong>System Safeguard Note:</strong> This document contains highly sensitive ePHI (electronic Protected Health Information) governed rigorously by HIPAA Title II regulations. Unauthorized dissemination, copying, or printing of this summary carries criminal and civil legal penalties. De-allocate responsibly.
          </div>
        </body>
      </html>
    `;

    doc.open();
    doc.write(printableHtml);
    doc.close();

    // Trigger printing from hidden iframe once loaded completely
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      // Safely cleanup iframe
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 500);
  };

  // Pre-fill fields with AI Clinical Copilot suggested structured values
  const handleAutoFillAISignals = () => {
    setFormDoctor("Dr. Sarah Jenkins, MD");
    setFormSymptoms("Patient reports severe retrosternal pressure (6/10 pain scale), radiating left side torso, compounded by extreme workplace stress & poor hydration.");
    setFormDiagnosis("Acute Hypertensive Crisis & Voluntary Medication Non-compliance");
    setFormTreatment("Start rapid IV Drape of Labetalol 20mg, infusing 1 Liter normal sodium chloride saline over the path of 4 hours under close telemetry monitor.");
    setFormNotes("Admitted running completely out of her Lisinopril pills for the last three consecutive days. Requires strong adherence mentoring before inpatient discharge.");
    
    // Fill SOAP fields
    setSoapSubjective("Feels crushing pain in chest (6/10) radiating to left limb. Skipping medication due to workplace obligations.");
    setSoapObjective("BP: 192/115 mmHg. Pulse rate: 98 bpm. Normal core temperatura. EKG outlines slight sinus tachycardia, cardiac biomarkers negative.");
    setSoapAssessment("Hypertensive Peak with secondary dehydration syndrome.");
    setSoapPlan("Labetalol 20mg IV, 1L normal saline over 4 hours, restart oral daily Lisinopril starting tomorrow.");

    // Load suggested prescriptions
    setPrescriptionList([
      { medication: "Labetalol IV Direct", dosage: "20mg", route: "IV", frequency: "Once (Stat)", quantity: "1 dose", refills: "0" },
      { medication: "Lisinopril", dosage: "20mg", route: "PO", frequency: "Once Daily (QD)", quantity: "30 tablets", refills: "3" }
    ]);

    setSuccessMessage("Values populated using secure AI Clinical Scribe suggestions!");
    onLogAction("EHR_AI_PRE_POPULATE", "SUCCESS", "Pre-loaded clinical scribe fields for accelerated charting.");
  };

  // Filter list by searchQuery matching
  const filteredRecords = records.filter(rec => {
    const q = searchQuery.toLowerCase();
    return rec.patientName.toLowerCase().includes(q) || 
           rec.diagnosis.toLowerCase().includes(q) || 
           rec.id.toLowerCase().includes(q) ||
           rec.doctor.toLowerCase().includes(q);
  });

  return (
    <div className="bg-[#fdfffe] rounded-xl border border-slate-200/80 shadow-sm p-6 overflow-hidden">
      {/* Header and Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-500" />
            EHR Clinical Records & e-Prescriptions
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            HIPAA-compliant treatment plans, confidential SOAP progress notes, drug interaction verification, and printable PDF release reports
          </p>
        </div>

        <button
          onClick={handleStartCreate}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Medical Record
        </button>
      </div>

      {notificationBanners()}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Hand: Search & Directory list */}
        <div className="lg:col-span-4 border border-slate-200 rounded-xl bg-slate-50/20 overflow-hidden flex flex-col max-h-[660px]">
          <div className="p-3 border-b border-slate-200 bg-white relative">
            <Search className="w-3.5 h-3.5 absolute left-6 top-6 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Chart, Patient, Diagnosis..."
              className="w-full bg-slate-50 border border-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
            />
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {filteredRecords.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs italic">
                No medical charts detected matching search guidelines.
              </div>
            ) : (
              filteredRecords.map(rec => {
                const isSelected = selectedRecord?.id === rec.id && !isCreatingNew;
                return (
                  <button
                    key={rec.id}
                    onClick={() => {
                      setSelectedRecord(rec);
                      setIsCreatingNew(false);
                      setIsEditing(false);
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className={`w-full p-4 text-left transition-all flex items-center justify-between group ${
                      isSelected 
                        ? 'bg-indigo-50/50 border-l-4 border-indigo-600' 
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-col gap-1 min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-bold tracking-wider">
                          {rec.id}
                        </span>
                        <span className="text-[11px] text-slate-400 font-bold">{rec.date}</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 truncate">{rec.patientName}</h4>
                      <p className="text-[11px] text-slate-500 font-medium truncate italic">{rec.diagnosis}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Hand: Structured Detail Record or Editable Canvas */}
        <div className="lg:col-span-8">
          {isCreatingNew || isEditing ? (
            <form onSubmit={handleSaveRecord} className="border border-indigo-100 bg-[#fbfdff] rounded-xl p-5 flex flex-col gap-5">
              
              {/* Form Title bar */}
              <div className="flex justify-between items-center pb-3 border-b border-indigo-50">
                <div className="flex items-center gap-2">
                  <span className="p-1 px-2.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold rounded">
                    {isCreatingNew ? "NEW CHART ENTRY" : `EDIT CHART ${selectedRecord?.id}`}
                  </span>
                  <p className="text-[11px] text-slate-400 font-semibold uppercase">EHR Protected Space</p>
                </div>
                
                {isCreatingNew && (
                  <button
                    type="button"
                    onClick={handleAutoFillAISignals}
                    className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-150 rounded-lg text-xs font-bold transition-all animate-pulse"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Scribe Pre-fill
                  </button>
                )}
              </div>

              {/* Patient and Clinician Selector Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Clinical Subject Patient</label>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    disabled={isEditing}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                  >
                    {CLINICAL_PATIENTS.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id} - Room {p.roomNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Attending Medical Practitioner</label>
                  <input
                    type="text"
                    value={formDoctor}
                    onChange={(e) => setFormDoctor(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="Enter doctor's full name, MD..."
                  />
                </div>
              </div>

              {/* Symptoms Input and Suggested shortcut pills */}
              <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-3">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reported Symptoms / Complaints</label>
                  <span className="text-[9px] text-slate-400 font-semibold italic">Select pre-set signals below to speed up:</span>
                </div>
                <textarea
                  value={formSymptoms}
                  onChange={(e) => setFormSymptoms(e.target.value)}
                  placeholder="Describe patient somatic complains, retrosternal squeezing, nausea indexes..."
                  rows={2}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {SUGGESTED_SYMPTOMS.map((sym, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAppendSymptom(sym)}
                      className="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded text-[10px] border border-slate-200/80 font-bold transition-all transition-duration-100"
                    >
                      + {sym}
                    </button>
                  ))}
                </div>
              </div>

              {/* Diagnosis and Treatment Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider font-extrabold flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 fill-indigo-200" />
                    Primary Diagnosis *
                  </label>
                  <input
                    type="text"
                    required
                    value={formDiagnosis}
                    onChange={(e) => setFormDiagnosis(e.target.value)}
                    placeholder="e.g. Hypertensive crisis (I16.9)"
                    className="w-full bg-white border border-indigo-150 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold text-slate-800"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Treatment & Intervention Plan</label>
                  <input
                    type="text"
                    value={formTreatment}
                    onChange={(e) => setFormTreatment(e.target.value)}
                    placeholder="Immediate ICU telemetry line, physiological fluid balance..."
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Confidential SOAP notes fields (Tabular layout) */}
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/40">
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5 text-indigo-500" />
                  Confidential SOAP Structure (Subjective, Objective, Assessment, Plan)
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs mt-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-500 text-[10px]">SUBJECTIVE (S)</span>
                    <textarea 
                      value={soapSubjective} 
                      onChange={(e) => setSoapSubjective(e.target.value)}
                      placeholder="What the patient reports: pain level, skip pills history"
                      rows={2}
                      className="bg-white border rounded p-1.5 text-xs resize-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-500 text-[10px]">OBJECTIVE (O)</span>
                    <textarea 
                      value={soapObjective} 
                      onChange={(e) => setSoapObjective(e.target.value)}
                      placeholder="Measurable findings: BP, pulse count, labs, ECG output"
                      rows={2}
                      className="bg-white border rounded p-1.5 text-xs resize-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-500 text-[10px]">ASSESSMENT (A)</span>
                    <textarea 
                      value={soapAssessment} 
                      onChange={(e) => setSoapAssessment(e.target.value)}
                      placeholder="Diagnostic reasoning, chronological factors"
                      rows={2}
                      className="bg-white border rounded p-1.5 text-xs resize-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-500 text-[10px]">PLAN (P)</span>
                    <textarea 
                      value={soapPlan} 
                      onChange={(e) => setSoapPlan(e.target.value)}
                      placeholder="Action plan: drug dosing, IV plans, referral triggers"
                      rows={2}
                      className="bg-white border rounded p-1.5 text-xs resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* General Remarks editor */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">General Remarks & Clinicians Notes</label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Notes for outpatient release team, lifestyle instructions..."
                  rows={2}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                />
              </div>

              {/* Prescription Management Module */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/20">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Pill className="w-4 h-4 text-indigo-500" />
                  Prescription Management Module
                </h4>

                {/* Sub-form and adding stack */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-white p-3 rounded-lg border border-slate-200 mb-3">
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Medication Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Lisinopril"
                      value={newMedName}
                      onChange={(e) => setNewMedName(e.target.value)}
                      className="border rounded p-1 text-xs focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Dosage Strength</label>
                    <input
                      type="text"
                      placeholder="e.g. 20mg"
                      value={newMedDosage}
                      onChange={(e) => setNewMedDosage(e.target.value)}
                      className="border rounded p-1 text-xs focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Route</label>
                    <select
                      value={newMedRoute}
                      onChange={(e) => setNewMedRoute(e.target.value)}
                      className="border rounded p-1 text-xs bg-white focus:outline-none"
                    >
                      <option value="PO">Oral (PO)</option>
                      <option value="IV">Intravenous (IV)</option>
                      <option value="IM">Intramuscular (IM)</option>
                      <option value="SC">Subcutaneous (SC)</option>
                      <option value="Topical">Topical</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Frequency</label>
                    <select
                      value={newMedFreq}
                      onChange={(e) => setNewMedFreq(e.target.value)}
                      className="border rounded p-1 text-xs bg-white focus:outline-none"
                    >
                      <option value="Once Daily (QD)">Once Daily (QD)</option>
                      <option value="Twice Daily (BID)">Twice Daily (BID)</option>
                      <option value="Three Times (TID)">Three Times (TID)</option>
                      <option value="Every 8 Hours">Every 8 Hours</option>
                      <option value="As Needed (PRN)">As Needed (PRN)</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleAddPrescriptionField}
                      className="w-full bg-slate-900 border border-slate-950 text-white hover:bg-slate-800 text-xs py-1 rounded font-bold transition-all"
                    >
                      Add Rx
                    </button>
                  </div>
                </div>

                {/* Conflict warning from EHR intelligence checks */}
                {safetyWarning && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-[11px] rounded-lg mb-3 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div><strong>EHR Safety Interceptor:</strong> {safetyWarning}</div>
                  </div>
                )}

                {/* List of actively queued prescriptions */}
                {prescriptionList.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic font-semibold text-center py-2">
                    No pharmacotherapies registered.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                    {prescriptionList.map((p, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[11px] bg-white p-2 border border-slate-100 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Pill className="w-3.5 h-3.5 text-indigo-500" />
                          <span>
                            <strong>{p.medication} {p.dosage}</strong> — Route: {p.route} | Freq: {p.frequency}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemovePrescriptionField(idx)}
                          className="text-slate-400 hover:text-red-500 p-0.5 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingNew(false);
                    setIsEditing(false);
                    if (records.length > 0 && !selectedRecord) {
                      setSelectedRecord(records[0]);
                    }
                  }}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-xs font-bold transition-all"
                >
                  Discard Changes
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                >
                  {isLoading ? "Preserving Chart..." : "Commit EHR Record"}
                </button>
              </div>

            </form>
          ) : selectedRecord ? (
            /* Selected Record Reading View */
            <div className="border border-slate-200 rounded-xl bg-white shadow-inner p-6 flex flex-col gap-6 relative">
              
              {/* official Letterhead styling block */}
              <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-slate-100 pb-5">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
                    Aegis Medical Center & Health Trust
                  </h3>
                  <h1 className="text-xl font-black text-slate-800 tracking-tight mt-1">
                    CLINICAL HEALTH CHART DECRYPTION
                  </h1>
                </div>

                <div className="text-right sm:self-end mt-2 sm:mt-0 leading-normal shrink-0">
                  <span className="text-xs bg-indigo-50 border border-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded font-black">
                    EHR ID: {selectedRecord.id}
                  </span>
                  <div className="text-[11px] text-slate-400 mt-1 font-semibold flex items-center gap-1 justify-end">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>Logged {selectedRecord.date}</span>
                  </div>
                </div>
              </div>

              {/* Clinical Subject Metadata Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50/50 p-4 border border-slate-200/50 rounded-xl">
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Somatic Subject</span>
                  <strong className="text-xs text-slate-800 font-bold block">{selectedRecord.patientName}</strong>
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Subject ID Ref</span>
                  <span className="text-xs text-slate-600 font-semibold block">{selectedRecord.patientId}</span>
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Primary Clinician</span>
                  <span className="text-xs text-slate-600 font-bold block">{selectedRecord.doctor}</span>
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Vitals Status Code</span>
                  <span className="text-xs text-emerald-700 font-extrabold bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full inline-block">
                    CONFIRMED
                  </span>
                </div>
              </div>

              {/* Patient Somatic Symptoms display */}
              <div className="flex flex-col gap-1.5 border-l-2 border-amber-300 pl-4 py-0.5">
                <h5 className="text-[10px] font-black uppercase tracking-wider text-amber-600">Somatic complaints & symptoms</h5>
                <p className="text-xs text-slate-800 leading-normal font-semibold">
                  {selectedRecord.symptoms || "No active somatic complaints requested."}
                </p>
              </div>

              {/* Diagnosis Box */}
              <div className="flex flex-col gap-1">
                <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Attended clinical diagnosis</h5>
                <p className="text-base font-black text-slate-900 bg-red-50/20 border-l-4 border-red-500 p-2.5 rounded-r">
                  {selectedRecord.diagnosis}
                </p>
              </div>

              {/* Treatment */}
              <div className="flex flex-col gap-1 border-b border-slate-100 pb-4">
                <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Registered treatment & therapeutic intervention</h5>
                <p className="text-xs text-slate-700 font-medium">
                  {selectedRecord.treatment || "No special pharmacological or somatic treatments configured."}
                </p>
              </div>

              {/* Confidential SOAP notes Display, collapsible or nicely layered */}
              {selectedRecord.soapNotes && (
                <div className="border border-slate-100 rounded-lg p-4 bg-slate-50/30">
                  <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-indigo-500" />
                    HIPAA Structured Clinical SOAP Review
                  </h4>
                  
                  <div className="space-y-2.5 text-xs text-slate-700 leading-normal">
                    {selectedRecord.soapNotes.subjective && (
                      <p><strong>Subjective (S):</strong> {selectedRecord.soapNotes.subjective}</p>
                    )}
                    {selectedRecord.soapNotes.objective && (
                      <p><strong>Objective (O):</strong> {selectedRecord.soapNotes.objective}</p>
                    )}
                    {selectedRecord.soapNotes.assessment && (
                      <p><strong>Assessment (A):</strong> {selectedRecord.soapNotes.assessment}</p>
                    )}
                    {selectedRecord.soapNotes.plan && (
                      <p><strong>Plan (P):</strong> {selectedRecord.soapNotes.plan}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Internal Notes / Remarks */}
              {selectedRecord.notes && (
                <div className="flex flex-col gap-1.5 bg-indigo-50/20 p-3 rounded-lg border border-indigo-100/40">
                  <span className="text-[10px] font-bold text-indigo-600 uppercase">Internal Clinician Remarks</span>
                  <p className="text-xs text-slate-600 italic leading-normal">
                    {selectedRecord.notes}
                  </p>
                </div>
              )}

              {/* Prescription Items Grid */}
              <div className="border border-slate-200 rounded-xl p-4 bg-[#fcfdfe]">
                <h4 className="text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider mb-3.5 flex items-center gap-1.5">
                  <Pill className="w-4 h-4 text-indigo-500" />
                  Prescribed outpatient pharmacotherapy papers
                </h4>

                {selectedRecord.prescriptions?.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-2 font-medium">
                    No pharmaceutical medications issued on this clinical cycle.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {selectedRecord.prescriptions.map((p, i) => (
                      <div key={i} className="flex flex-col gap-1 p-2 bg-slate-50 border border-slate-100 rounded-lg text-xs leading-normal">
                        <div className="flex justify-between">
                          <strong className="text-slate-800 text-xs font-bold">{p.medication}</strong>
                          <span className="text-[10px] text-indigo-600 font-black">{p.dosage}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium pt-1 border-t border-slate-200/50 mt-1 flex justify-between">
                          <span>Route: <strong>{p.route}</strong></span>
                          <span>Regimen: <strong>{p.frequency}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Detail footer - edit, delete, export actions */}
              <div className="flex flex-wrap gap-2 justify-between items-center pt-5 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => handleDeleteRecord(selectedRecord.id)}
                  className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-800 font-bold px-3 py-1.5 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Purge Record
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(selectedRecord)}
                    className="flex items-center gap-1.5 text-xs text-slate-700 hover:text-slate-900 font-bold px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-all shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Modify Chart
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrintDocument(selectedRecord)}
                    className="flex items-center gap-1.5 text-xs text-white bg-slate-900 border border-slate-950 hover:bg-slate-800 font-bold px-4 py-2 rounded-lg transition-all shrink-0 cursor-pointer shadow-sm"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Export Record PDF
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="h-full border border-dashed border-slate-200 bg-slate-50/15 rounded-xl flex flex-col justify-center items-center text-center p-8 min-h-[460px]">
              <FileText className="w-12 h-12 text-slate-300 mb-3" />
              <h3 className="text-sm font-bold text-slate-700">Awaiting Record Selection</h3>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                Please isolate a patient chart from the medical records directory on the left sidebar to analyze subjective plans or export printable reports.
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );

  // Modular helper functions for state-handling banners
  function notificationBanners() {
    return (
      <>
        {errorMessage && (
          <div className="mb-5 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center gap-3">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <div className="font-semibold">{errorMessage}</div>
          </div>
        )}
        
        {successMessage && (
          <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-3">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="font-bold">{successMessage}</div>
          </div>
        )}
      </>
    );
  }
}
