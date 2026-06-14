import { User, AuditLog, Patient, MedicalRecord, BedOccupancy, Permission } from './types';

export const SYSTEM_PERMISSIONS: Permission[] = [
  { id: 'p_read_patients', name: 'Read Patient Dossiers', description: 'View general patient profile card records', module: 'PATIENTS' },
  { id: 'p_write_patients', name: 'Write Patient Dossiers', description: 'Create and update patient general profiles', module: 'PATIENTS' },
  { id: 'p_read_records', name: 'Read Protected Medical Records', description: 'View highly confidential treatment summaries and clinical notes', module: 'MEDICAL_RECORDS' },
  { id: 'p_write_records', name: 'Write Medical Notes', description: 'Add details to EHR (Electronic Health Record) clinical journals', module: 'MEDICAL_RECORDS' },
  { id: 'p_prescribe', name: 'Issue Prescription Papers', description: 'Digitally authorize pharmacy prescriptions for medicinal assets', module: 'PRESCRIPTIONS' },
  { id: 'p_billing_write', name: 'Process Billing Accounts', description: 'Amend patient transaction records and process insurance bills', module: 'BILLING' },
  { id: 'p_ai_copilot', name: 'Access AI Clinical Assistants', description: 'Utilize automated clinical summaries, speech transcripts, and report charts', module: 'AI_COPILOT' },
  { id: 'p_admin_access', name: 'System Security Panel Access', description: 'Update role structures and track global activity audit files', module: 'ADMIN_PANEL' }
];

export const ROLE_PERMISSIONS_MATRIX: Record<string, string[]> = {
  ADMIN: ['p_read_patients', 'p_write_patients', 'p_read_records', 'p_write_records', 'p_prescribe', 'p_billing_write', 'p_ai_copilot', 'p_admin_access'],
  DOCTOR: ['p_read_patients', 'p_read_records', 'p_write_records', 'p_prescribe', 'p_ai_copilot'],
  NURSE: ['p_read_patients', 'p_read_records', 'p_write_records', 'p_ai_copilot'],
  PHARMACIST: ['p_read_patients', 'p_prescribe'],
  BILLING: ['p_read_patients', 'p_billing_write'],
  RECEPTIONIST: ['p_read_patients', 'p_write_patients']
};

export const MOCK_USERS: User[] = [
  { id: 'USR-081', email: 'doctor.sarah@aegis-health.org', fullName: 'Dr. Sarah Jenkins, MD', role: 'DOCTOR', department: 'Cardiology', isActive: true, lastLogin: '2026-06-13 21:40' },
  { id: 'USR-102', email: 'admin.frank@aegis-health.org', fullName: 'Frank Miller, CSO', role: 'ADMIN', department: 'Information Security', isActive: true, lastLogin: '2026-06-13 22:05' },
  { id: 'USR-044', email: 'nurse.olivia@aegis-health.org', fullName: 'Olivia Zhao, RN', role: 'NURSE', department: 'Emergency Medicine', isActive: true, lastLogin: '2026-06-13 18:15' },
  { id: 'USR-059', email: 'pharmacy.david@aegis-health.org', fullName: 'Dr. David Vance, PharmD', role: 'PHARMACIST', department: 'Clinical Pharmacy', isActive: true, lastLogin: '2026-06-13 19:30' },
  { id: 'USR-012', email: 'billing.clara@aegis-health.org', fullName: 'Clara Oswald', role: 'BILLING', department: 'Health Economics', isActive: true, lastLogin: '2026-06-13 09:00' }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  { id: 'AUD-3001', timestamp: '2026-06-13 22:04:12', userId: 'USR-102', userEmail: 'admin.frank@aegis-health.org', role: 'ADMIN', action: 'RBAC_SECURITY_POLICY_UPDATE', ipAddress: '10.140.22.4', status: 'SUCCESS', details: 'Updated Doctor permission matrix: Added p_ai_copilot privileges to Cardiology roster.' },
  { id: 'AUD-3002', timestamp: '2026-06-13 21:55:40', userId: 'USR-081', userEmail: 'doctor.sarah@aegis-health.org', role: 'DOCTOR', action: 'PROTECTED_EHR_ACCESS', ipAddress: '192.168.4.11', status: 'SUCCESS', details: 'Authorized decryption of medical record file MR-8930 (Patient: Arthur Dent) for clinical summary.' },
  { id: 'AUD-3003', timestamp: '2026-06-13 21:42:01', userId: 'USR-081', userEmail: 'doctor.sarah@aegis-health.org', role: 'DOCTOR', action: 'PRESCRIPTION_DIGITAL_SIGNATURE', ipAddress: '192.168.4.11', status: 'SUCCESS', details: 'Signed and broadcast high-priority prescription for Arthur Dent: Lisinopril 20mg QD.' },
  { id: 'AUD-3004', timestamp: '2026-06-13 21:18:22', userId: 'USR-044', userEmail: 'nurse.olivia@aegis-health.org', role: 'NURSE', action: 'MUTATION_ATTEMPT_BLOCKED', ipAddress: '192.168.5.83', status: 'DENIED', details: 'Attempted to modify medication pricing structures on Patient: Arthur Dent. Resource write rejected due to deficient RBAC clear level.' },
  { id: 'AUD-3005', timestamp: '2026-06-13 21:05:00', userId: 'USR-012', userEmail: 'billing.clara@aegis-health.org', role: 'BILLING', action: 'FRAUD_FLAG_DISPATCH', ipAddress: '10.12.83.19', status: 'FLAGGED', details: 'Fraud detection mechanism isolation-forest flagged Claim #CLM-432: Multi-billing mismatch identified for cardiovascular diagnostics.' }
];

export const CLINICAL_PATIENTS: Patient[] = [
  { id: 'PAT-001', name: 'Arthur Dent', age: 42, gender: 'Male', bloodType: 'O-Negative', admissionDate: '2026-06-10', status: 'OBSERVATION', roomNumber: 'ICU-304B', primaryDoctor: 'Dr. Sarah Jenkins', severityScore: 78, readmissionRisk: 'HIGH' },
  { id: 'PAT-002', name: 'Tricia McMillan', age: 29, gender: 'Female', bloodType: 'A-Positive', admissionDate: '2026-06-12', status: 'STABLE', roomNumber: 'Gen-102', primaryDoctor: 'Dr. Marcus Vance', severityScore: 32, readmissionRisk: 'LOW' },
  { id: 'PAT-003', name: 'Eleanor Vance', age: 67, gender: 'Female', bloodType: 'AB-Negative', admissionDate: '2026-06-08', status: 'CRITICAL', roomNumber: 'ICU-301A', primaryDoctor: 'Dr. Sarah Jenkins', severityScore: 91, readmissionRisk: 'HIGH' },
  { id: 'PAT-004', name: 'Ford Prefect', age: 38, gender: 'Other', bloodType: 'B-Positive', admissionDate: '2026-06-11', status: 'STABLE', roomNumber: 'Gen-211', primaryDoctor: 'Dr. Allison Reed', severityScore: 45, readmissionRisk: 'MEDIUM' },
  { id: 'PAT-005', name: 'Zaphod Beeblebrox', age: 45, gender: 'Male', bloodType: 'O-Positive', admissionDate: '2026-06-13', status: 'STABLE', roomNumber: 'Gen-204', primaryDoctor: 'Dr. Marcus Vance', severityScore: 21, readmissionRisk: 'LOW' }
];

export const MEDICAL_RECORDS_DB: MedicalRecord[] = [
  {
    id: 'REC-101',
    patientId: 'PAT-001',
    patientName: 'Arthur Dent',
    date: '2026-06-13',
    doctor: 'Dr. Sarah Jenkins, MD',
    diagnosis: 'Hypertensive Emergency & Moderate Dehydration',
    soapNotes: {
      subjective: 'Patient reports critical persistent retrosternal pressure scoring 6/10 on pain indices, radiating down the left pectoral girdle in conjunction with severe stress, dry mouth, and chronic work overload. Admits having skipped prescribed anti-hypertensive pills for the last three consecutive days.',
      objective: 'Sphygmomanometer states blood pressure at 192/115 mmHg. Core heart rate registered at 98 bpm. Normal O2 saturation index of 97%. Electrocardiogram shows minor sinus tachycardia, normal cardiac troponin markers, and trace sinus rhythm without absolute ST-segment disruption. Skin exhibits poor turgor.',
      assessment: 'Primary diagnosis of hypertensive emergency. Trace indices of moderate secondary physical dehydration, compounded by sudden, hazardous medication non-adherence.',
      plan: '1. Safely administer IV Labetalol 20mg immediately, titrating hourly to maintain gradual diastolic correction.\n2. Infuse 1 Liter of Normal Saline solution over next 4 hours to resolve vascular dehydration stress.\n3. Reinstate long-term prescription of Lisinopril 20mg daily.\n4. Monitor continuously in ICU ward with mandatory cardiological review.'
    },
    prescription: 'Llabetalol 20mg IV (Direct Infusion), Lisinopril 20mg tablets QD'
  }
];

export const INITIAL_BED_FORECAST: BedOccupancy[] = [
  { department: 'Cardiology Support', total: 40, occupied: 32, reserved: 4, icuTotal: 8, icuOccupied: 7 },
  { department: 'Critical Care (ICU)', total: 20, occupied: 17, reserved: 2, icuTotal: 20, icuOccupied: 17 },
  { department: 'General Internal Medicine', total: 120, occupied: 94, reserved: 15, icuTotal: 10, icuOccupied: 4 },
  { department: 'Emergency Medicine', total: 50, occupied: 41, reserved: 0, icuTotal: 12, icuOccupied: 10 },
  { department: 'Neurology Critical Care', total: 25, occupied: 18, reserved: 3, icuTotal: 10, icuOccupied: 8 }
];

// Audio Sample transcripts to simulate Whisper Speech-To-Text input for the Clinical Copilot
export const WHISPER_SPEECH_SAMPLES = [
  {
    label: 'Cardiology Consult (Hypetensive Crisis)',
    transcript: "Alright, the patient is Arthur Dent, 42-year-old male. He presents today with severe retrosternal squeezing pain that he rates at a 6 out of 10. He says it's radiating to his left side. He admits he's been under an immense amount of chronic pressure at work and actually ran out of his blood pressure pills three days ago. On exam, he is tachycardic at 98 BPM, his skin turgor is sluggish showing key signs of dehydration, and most importantly, his blood pressure is dangerously high at 192 over 115 mmHg. EKG doesn't show any ST elevations, and cardiac enzymes came back completely negative, so we can rule out an acute MI for now. My clinical assessment is a hypertensive emergency secondary to medication non-compliance combined with dehydration stress. For the treatment plan, we are going to start an active IV drape of Labetalol 20 milligrams, titrate it carefully to slowly drop his pressure,. Then let's hydrate him with a full liter of IV normal saline over four hours, and we'll restart him on his normal oral Lisinopril 20 milligrams daily starting tomorrow morning. Let's place him in critical status for close hourly monitoring.",
    doctor: 'Dr. Sarah Jenkins'
  },
  {
    label: 'Pediatric Visit (Mild Asthmatic Flare-Up)',
    transcript: "The patient is Timmy McMillan, a 7-year-old male with a history of reactive airway disease. His mother reports he spent the weekend playing in a grassy park and developed a progressive harsh chesty dry cough, moderate expiratory wheezing, and is using his abdominal muscles, accessory muscles, to breathe. TIMMY states his throat feels tight. On physical exam, he has bilateral expiratory wheezes across all pulmonary lobes. Pulse oximetry shows 94 percent on room air. Heart rate is slightly elevated at 105 beats per minute due to physical anxiety. Normal temperature. Assessment is a mild to moderate acute bronchial asthma recurrence, likely triggered by severe environmental pollen count. Plan: we will administer Albuterol nebulizer 2.5 milligrams right now in clinic, reassess his breath sounds in 20 minutes, and start a 5-day cycle of oral Prednisolone 15 milligrams daily to reduce sub-epithelial edema. We will also instruct mother to schedule a follow-up allergen screen in two weeks.",
    doctor: 'Dr. Allison Reed'
  }
];

// Scribe templates for handwriting OCR recognition
export const HANDWRITTEN_OCR_SAMPLES = [
  {
    id: 'ocr-rx-1',
    imageLabel: 'Scribbled Rx #10928 (Jenkins)',
    rawText: 'AEGIS CARDIAC CENTER\nDr. Sarah Jenkins, MD\n\nRx: Lisinopril 20mg -- Disp: #30\nSig: 1 tab po QD @ morning\nRefills: x3\nCaution: monitor BP',
    extracted: {
      medication: 'Lisinopril',
      dosage: '20mg',
      frequency: 'Once Daily (QD)',
      route: 'Oral (po)',
      quantity: '30 tablets',
      refills: '3',
      confidence: '98%'
    }
  },
  {
    id: 'ocr-rx-2',
    imageLabel: 'Emergency Dept Rx #55321 (Reed)',
    rawText: 'EMERGENCY CLINICAL CHART\nRx: Amoxicillin 500mg\nTake 1 cap PO q8h x 10 days for strep pharyngitis\nDispense qty 30 caps\nNo substitutions.',
    extracted: {
      medication: 'Amoxicillin',
      dosage: '500mg',
      frequency: 'Every 8 Hours (q8h)',
      route: 'Oral (PO)',
      quantity: '30 capsules',
      refills: '0',
      confidence: '95%'
    }
  }
];

// Multi-Agent simulation actions and dialogues
export const MULTI_AGENT_SCRIPT = {
  workflow_name: "Discharge & Outpatient Referral Workflow",
  steps: [
    {
      agent: "Reception Agent",
      status: "done",
      message: "Greeting Arthur Dent. Verifying demographical profiles, updated legal address, and insurance membership ledger CLM-992. Directing patient to the central checkout station for discharge orchestration."
    },
    {
      agent: "Doctor Agent",
      status: "done",
      message: "Formulating medical records release file MR-8930. Signing Electronic Health Record (EHR) audit code. Transferring digital prescription for Lisinopril 20mg and lab work requirements to the Pharmacy Agent."
    },
    {
      agent: "Pharmacy Agent",
      status: "thinking",
      message: "Processing electronic prescription. Checking inventory for Lisinopril 20mg (30 Qty). Stock confirmed in Section B-12. Auto-running Drug-Drug Interaction security check ... Lisinopril safely cleared. Dispensing script instructions to Arthur Dent."
    },
    {
      agent: "Billing Agent",
      status: "alert",
      message: "Calculating copay and insurance allocation. Isolation-forest fraud model evaluated... SUCCESS (Anomaly Score 0.12 - Secure). Processing copay amount of $15.00 via health spending account credit."
    },
    {
      agent: "Reminder Agent",
      status: "done",
      message: "Scheduling patient timeline records. Triggering automatic text alert for morning Lisinopril dosage. Enrolled calendar alarm for Cardiologist follow-up consultation in exactly 2 weeks."
    }
  ]
};

// Relation structure representing our Medical Knowledge Graph
export const KNOWLEDGE_GRAPH_NODES = [
  { id: 'n1', label: 'Hypertension', type: 'DISEASE', color: '#ff2d55' },
  { id: 'n2', label: 'Dehydration', type: 'CONDITION', color: '#ff9500' },
  { id: 'n3', label: 'Lisinopril', type: 'DRUG', color: '#34c759' },
  { id: 'n4', label: 'Angiotensin II Receptor', type: 'PROTEIN', color: '#5856d6' },
  { id: 'n5', label: 'Renin-Angiotensin System', type: 'BIOLOGICAL_PATHWAY', color: '#007aff' },
  { id: 'n6', label: 'Elevated BP', type: 'SYMPTOM', color: '#af52de' },
  { id: 'n7', label: 'Retrosternal Squeezing', type: 'SYMPTOM', color: '#af52de' }
];

export const KNOWLEDGE_GRAPH_LINKS = [
  { source: 'n1', target: 'n6', label: 'MANIFESTS_AS' },
  { source: 'n1', target: 'n7', label: 'MAY_CAUSE' },
  { source: 'n2', target: 'n1', label: 'EXACERBATES' },
  { source: 'n3', target: 'n1', label: 'TREATS' },
  { source: 'n3', target: 'n4', label: 'INHIBITS' },
  { source: 'n4', target: 'n5', label: 'REGULATES' },
  { source: 'n1', target: 'n5', label: 'ASSOCIATED_WITH' }
];
