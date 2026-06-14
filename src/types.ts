export type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE' | 'PHARMACIST' | 'BILLING' | 'RECEPTIONIST';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  department: string;
  isActive: boolean;
  lastLogin?: string;
}

export interface Permission {
  id: string;
  name: string;
  description: string;
  module: 'PATIENTS' | 'MEDICAL_RECORDS' | 'PRESCRIPTIONS' | 'BILLING' | 'AI_COPILOT' | 'ADMIN_PANEL';
}

export interface RolePermissions {
  role: UserRole;
  permissions: string[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  role: UserRole;
  action: string;
  ipAddress: string;
  status: 'SUCCESS' | 'DENIED' | 'FLAGGED';
  details: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  bloodType: string;
  admissionDate: string;
  status: 'STABLE' | 'OBSERVATION' | 'CRITICAL' | 'DISCHARGED';
  roomNumber: string;
  primaryDoctor: string;
  severityScore: number; // 1-100
  readmissionRisk: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  doctor: string;
  diagnosis: string;
  soapNotes: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  prescription: string;
}

export interface BedOccupancy {
  department: string;
  total: number;
  occupied: number;
  reserved: number;
  icuTotal: number;
  icuOccupied: number;
}

export interface AgentSpeaker {
  id: string;
  name: string;
  avatar: string;
  color: string;
  role: string;
}

export interface AgentChatMessage {
  id: string;
  agentId: string;
  agentName: string;
  timestamp: string;
  message: string;
  target?: string;
  status?: 'thinking' | 'done' | 'alert';
}
