import React, { useState, useEffect } from 'react';
import { 
  Receipt, Plus, Search, User, ShieldCheck, CreditCard, Calendar, 
  Printer, Trash2, ArrowUpRight, CheckCircle2, AlertCircle, Sparkles, 
  ChevronRight, ArrowLeft, Pill, FileCode, Check, BarChart3, TrendingUp, 
  ShieldAlert, DollarSign, Wallet, FileText, Send, Landmark
} from 'lucide-react';
import { CLINICAL_PATIENTS } from '../data';

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface Invoice {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  dueDate: string;
  status: 'PAID' | 'UNPAID' | 'PARTIAL' | 'OVERDUE';
  items: InvoiceItem[];
  totalAmount: number;
  insuranceCovered: number;
  patientPaid: number;
  patientOwed: number;
  insuranceClaimId: string | null;
  insuranceProvider: string;
}

interface InsuranceClaim {
  id: string;
  invoiceId: string;
  patientId: string;
  patientName: string;
  insuranceProvider: string;
  policyNumber: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedDate: string;
  processedDate: string | null;
  amountClaimed: number;
  amountApproved: number;
  denialReason: string | null;
}

interface PaymentLedger {
  id: string;
  invoiceId: string;
  patientId: string;
  patientName: string;
  amount: number;
  method: 'CREDIT_CARD' | 'CASH' | 'BANK_TRANSFER' | 'INSURANCE_COPAY';
  date: string;
  transactionRef: string;
}

interface BillingManagerProps {
  onLogAction: (action: string, status: string, details: string) => void;
}

export function BillingManager({ onLogAction }: BillingManagerProps) {
  // Master lists and state
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [payments, setPayments] = useState<PaymentLedger[]>([]);

  // Selected details
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [activeTab, setActiveTab] = useState<'invoices' | 'claims' | 'transactions' | 'reports'>('invoices');

  // Interactive flow triggers
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Creation fields
  const [selectedPatientId, setSelectedPatientId] = useState('PAT-001');
  const [dueDate, setDueDate] = useState('');
  const [invoiceProvider, setInvoiceProvider] = useState('Blue Cross Blue Shield');
  
  // Custom Invoice Items list
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([
    { description: 'Physician Specialty Cardiology Review', quantity: 1, unitPrice: 350, amount: 350 }
  ]);
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);
  const [newItemPrice, setNewItemPrice] = useState(100);

  // Recording Payment fields
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'CREDIT_CARD' | 'CASH' | 'BANK_TRANSFER'>('CREDIT_CARD');
  const [payRef, setPayRef] = useState('');

  // Claims creation fields
  const [claimPolicyNumber, setClaimPolicyNumber] = useState('POL-BCBS-11004');
  const [claimAmount, setClaimAmount] = useState('');

  // Loading/Feedback flags
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Preset Billing Charge Catalog Items for Speed
  const CHARGE_CATALOG = [
    { description: 'Emergency Department Level 3 Triage Surcharge', price: 850 },
    { description: 'ICU Standard Inpatient Ward Room (Daily Tariff)', price: 1800 },
    { description: 'Comprehensive Sepsis Panel Diagnostic Labs', price: 950 },
    { description: 'Cardiovascular Electrocardiogram (ECG) Tracing', price: 350 },
    { description: 'Normal Saline Sterile Solution IV Fluid (1L Pack)', price: 60 },
    { description: 'Post-Operative Appendectomy Suture Kit', price: 420 },
    { description: 'Specialist General Practitioner Consultation Surcharge', price: 250 }
  ];

  // Fetch billing states from full-stack system APIs
  const fetchBillingData = async (silent = false) => {
    if (!silent) setIsLoading(true);
    setErrorMsg(null);
    try {
      const [invRes, clmRes, payRes] = await Promise.all([
        fetch('/api/billing/invoices'),
        fetch('/api/billing/claims'),
        fetch('/api/billing/payments')
      ]);

      if (invRes.ok && clmRes.ok && payRes.ok) {
        const invoicesList: Invoice[] = await invRes.json();
        const claimsList: InsuranceClaim[] = await clmRes.json();
        const paymentsList: PaymentLedger[] = await payRes.json();

        setInvoices(invoicesList);
        setClaims(claimsList);
        setPayments(paymentsList);

        // Auto-select first invoice if available and none selected yet
        if (invoicesList.length > 0 && !selectedInvoice) {
          setSelectedInvoice(invoicesList[0]);
        } else if (selectedInvoice) {
          // Keep current selection fresh of data changes
          const fresh = invoicesList.find(i => i.id === selectedInvoice.id);
          if (fresh) setSelectedInvoice(fresh);
        }
      } else {
        throw new Error("HTTP Handshake failed during billing directory synchronization.");
      }
    } catch (err) {
      console.warn("REST Billing APIs temporarily unreachable. Triggering client backup state routing.", err);
      // Setup local mock simulation backup (matches database state in server.ts)
      initOfflineBillingBackup();
    } finally {
      setIsLoading(false);
    }
  };

  const initOfflineBillingBackup = () => {
    // Mimic backup arrays matching server model
    const mockInvs: Invoice[] = [
      {
        id: "INV-2026-001",
        patientId: "PAT-001",
        patientName: "Arthur Dent",
        date: "2026-06-11",
        dueDate: "2026-07-11",
        status: "PARTIAL",
        items: [
          { description: "ICU Ward Accommodation & Monitoring (Per Day)", quantity: 3, unitPrice: 1200, amount: 3600 },
          { description: "Intravenous Labetalol Administration & Lab Work", quantity: 1, unitPrice: 450, amount: 450 },
          { description: "Electrocardiogram Diagnostics (ECG) & Review", quantity: 1, unitPrice: 350, amount: 350 },
          { description: "Normal Saline (1L Hydration Cycle Pack)", quantity: 2, unitPrice: 60, amount: 120 }
        ],
        totalAmount: 4520,
        insuranceCovered: 3500,
        patientPaid: 600,
        patientOwed: 420,
        insuranceClaimId: "CLM-301",
        insuranceProvider: "Blue Cross Blue Shield",
      },
      {
        id: "INV-2026-002",
        patientId: "PAT-002",
        patientName: "Tricia McMillan",
        date: "2026-06-12",
        dueDate: "2026-07-12",
        status: "PAID",
        items: [
          { description: "Outpatient Day Surgery Room", quantity: 1, unitPrice: 1500, amount: 1500 },
          { description: "Robotic Appendectomy Procedure Support", quantity: 1, unitPrice: 4800, amount: 4800 },
          { description: "Anesthesia Surcharge Plan A", quantity: 1, unitPrice: 1200, amount: 1250 },
          { description: "Post-Op Inpatient Hydration Suture Pack", quantity: 1, unitPrice: 300, amount: 250 }
        ],
        totalAmount: 7800,
        insuranceCovered: 7000,
        patientPaid: 800,
        patientOwed: 0,
        insuranceClaimId: "CLM-302",
        insuranceProvider: "Aetna",
      },
      {
        id: "INV-2026-003",
        patientId: "PAT-003",
        patientName: "Eleanor Vance",
        date: "2026-06-08",
        dueDate: "2026-07-08",
        status: "UNPAID",
        items: [
          { description: "Emergency Room (ER) Triage Priority Admission", quantity: 1, unitPrice: 850, amount: 850 },
          { description: "Comprehensive Sepsis Panel Diagnostic Labs", quantity: 1, unitPrice: 950, amount: 950 },
          { description: "Continuous Advanced Biometric ICU Room Surcharge", quantity: 5, unitPrice: 1800, amount: 9000 }
        ],
        totalAmount: 10800,
        insuranceCovered: 0,
        patientPaid: 0,
        patientOwed: 10800,
        insuranceClaimId: null,
        insuranceProvider: "Cigna",
      }
    ];

    const mockClaims: InsuranceClaim[] = [
      {
        id: "CLM-301",
        invoiceId: "INV-2026-001",
        patientId: "PAT-001",
        patientName: "Arthur Dent",
        insuranceProvider: "Blue Cross Blue Shield",
        policyNumber: "POL-BCBS-98319",
        status: "APPROVED",
        submittedDate: "2026-06-11",
        processedDate: "2026-06-13",
        amountClaimed: 3500,
        amountApproved: 3500,
        denialReason: null
      },
      {
        id: "CLM-302",
        invoiceId: "INV-2026-002",
        patientId: "PAT-002",
        patientName: "Tricia McMillan",
        insuranceProvider: "Aetna",
        policyNumber: "POL-AET-21148",
        status: "APPROVED",
        submittedDate: "2026-06-12",
        processedDate: "2026-06-13",
        amountClaimed: 7000,
        amountApproved: 7000,
        denialReason: null
      }
    ];

    const mockPayments: PaymentLedger[] = [
      {
        id: "TXN-501",
        invoiceId: "INV-2026-001",
        patientId: "PAT-001",
        patientName: "Arthur Dent",
        amount: 600,
        method: "CREDIT_CARD",
        date: "2026-06-12",
        transactionRef: "CC-VISA-8819A"
      },
      {
        id: "TXN-502",
        invoiceId: "INV-2026-001",
        patientId: "PAT-001",
        patientName: "Arthur Dent",
        amount: 3500,
        method: "INSURANCE_COPAY",
        date: "2026-06-13",
        transactionRef: "INS-BCBS-APPROVED"
      },
      {
        id: "TXN-503",
        invoiceId: "INV-2026-002",
        patientId: "PAT-002",
        patientName: "Tricia McMillan",
        amount: 800,
        method: "BANK_TRANSFER",
        date: "2026-06-13",
        transactionRef: "ACH-WIRE-01103"
      },
      {
        id: "TXN-504",
        invoiceId: "INV-2026-002",
        patientId: "PAT-002",
        patientName: "Tricia McMillan",
        amount: 7000,
        method: "INSURANCE_COPAY",
        date: "2026-06-13",
        transactionRef: "INS-AET-APPROVED"
      }
    ];

    setInvoices(mockInvs);
    setClaims(mockClaims);
    setPayments(mockPayments);
    if (mockInvs.length > 0 && !selectedInvoice) {
      setSelectedInvoice(mockInvs[0]);
    }
  };

  useEffect(() => {
    fetchBillingData();
  }, []);

  // Save/Create a new Invoice via endpoint
  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (invoiceItems.length === 0) {
      setErrorMsg("Items list is empty. Please add at least one line item charge to formulate the invoice.");
      return;
    }

    const patient = CLINICAL_PATIENTS.find(p => p.id === selectedPatientId) || CLINICAL_PATIENTS[0];
    const payload = {
      patientId: selectedPatientId,
      patientName: patient.name,
      items: invoiceItems,
      dueDate: dueDate || undefined,
      insuranceProvider: invoiceProvider
    };

    setIsLoading(true);
    try {
      const res = await fetch('/api/billing/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        setSuccessMsg(`Created invoice ${data.id} successfully!`);
        onLogAction("BILLING_INVOICE_CREATED", "SUCCESS", `Issued clinical invoice ${data.id} for patient ${data.patientName} for $${data.totalAmount}.`);
        setIsCreatingInvoice(false);
        setInvoiceItems([{ description: 'Physician Specialty Cardiology Review', quantity: 1, unitPrice: 350, amount: 350 }]);
        fetchBillingData(true);
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Submission rejected by Aegis Billing Service.");
      }
    } catch (err: any) {
      console.warn("Offline fallback triggered for invoice formulation.", err);
      // Sandbox implementation
      const mockNew: Invoice = {
        id: `INV-2026-${Math.floor(Math.random() * 900 + 400)}`,
        patientId: selectedPatientId,
        patientName: patient.name,
        date: new Date().toISOString().split('T')[0],
        dueDate: dueDate || new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
        status: "UNPAID",
        items: invoiceItems,
        totalAmount: invoiceItems.reduce((sum, i) => sum + (i.quantity * i.unitPrice), 0),
        insuranceCovered: 0,
        patientPaid: 0,
        patientOwed: invoiceItems.reduce((sum, i) => sum + (i.quantity * i.unitPrice), 0),
        insuranceClaimId: null,
        insuranceProvider: invoiceProvider
      };
      
      const refreshed = [mockNew, ...invoices];
      setInvoices(refreshed);
      setSelectedInvoice(mockNew);
      setSuccessMsg("Persisted Invoice locally inside browser sandbox.");
      onLogAction("BILLING_INVOICE_CREATED_OFFLINE", "SUCCESS", `Simulated clinical invoice ${mockNew.id} creation offline.`);
      setIsCreatingInvoice(false);
      setInvoiceItems([{ description: 'Physician Specialty Cardiology Review', quantity: 1, unitPrice: 350, amount: 350 }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Record a payment ledger entry
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!selectedInvoice) return;
    const numericAmount = Number(payAmount);

    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg("Please specify a valid numeric payment amount greater than zero.");
      return;
    }

    if (numericAmount > selectedInvoice.patientOwed) {
      setErrorMsg(`Payment amount $${numericAmount} exceeds the patient's maximum outstanding debt of $${selectedInvoice.patientOwed}.`);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/billing/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          amount: numericAmount,
          method: payMethod,
          transactionRef: payRef || undefined
        })
      });

      if (res.ok) {
        const tx = await res.json();
        setSuccessMsg(`Deposited $${tx.amount} payment towards ${selectedInvoice.id}!`);
        onLogAction("BILLING_PAYMENT_BOOKED", "SUCCESS", `Direct patient payment transaction of $${tx.amount} registered under reference code ${tx.transactionRef}`);
        setIsRecordingPayment(false);
        setPayAmount('');
        setPayRef('');
        fetchBillingData(true);
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Payment booking rejected by ledger rules.");
      }
    } catch (err: any) {
      console.warn("Offline fallback triggered for transaction posting.", err);
      const mockPay: PaymentLedger = {
        id: `TXN-${Math.floor(Math.random() * 900 + 600)}`,
        invoiceId: selectedInvoice.id,
        patientId: selectedInvoice.patientId,
        patientName: selectedInvoice.patientName,
        amount: numericAmount,
        method: payMethod,
        date: new Date().toISOString().split('T')[0],
        transactionRef: payRef || `REF-${Math.floor(Math.random() * 90000 + 10000)}`
      };

      setPayments([mockPay, ...payments]);
      
      const refreshedInvoices = invoices.map(i => {
        if (i.id === selectedInvoice.id) {
          const ptPaid = i.patientPaid + numericAmount;
          const ptOwed = Math.max(0, i.totalAmount - i.insuranceCovered - ptPaid);
          return {
            ...i,
            patientPaid: ptPaid,
            patientOwed: ptOwed,
            status: ptOwed === 0 ? "PAID" as const : "PARTIAL" as const
          };
        }
        return i;
      });

      setInvoices(refreshedInvoices);
      const match = refreshedInvoices.find(i => i.id === selectedInvoice.id) || null;
      setSelectedInvoice(match);

      setSuccessMsg("Deposited payment locally (Sandbox Buffer Mode).");
      onLogAction("BILLING_PAYMENT_BOOKED_OFFLINE", "SUCCESS", `Simulated transaction capture offline for $${numericAmount} on invoice ${selectedInvoice.id}`);
      setIsRecordingPayment(false);
      setPayAmount('');
      setPayRef('');
    } finally {
      setIsLoading(false);
    }
  };

  // Submit insurance claim
  const handleSubmitInsuranceClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!selectedInvoice) return;
    const claimedCost = Number(claimAmount);

    if (!claimedCost || claimedCost <= 0) {
      setErrorMsg("Submit a valid positive cost for insurance reimbursement auditing.");
      return;
    }

    if (claimedCost > selectedInvoice.totalAmount) {
      setErrorMsg(`Claimed costs $${claimedCost} cannot exceed total invoice value $${selectedInvoice.totalAmount}.`);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/billing/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          insuranceProvider: selectedInvoice.insuranceProvider || "Blue Cross Blue Shield",
          policyNumber: claimPolicyNumber,
          amountClaimed: claimedCost
        })
      });

      if (res.ok) {
        const claim = await res.json();
        setSuccessMsg(`Confidential claim submitted under ID ${claim.id}!`);
        onLogAction("INSURANCE_CLAIM_SUBMITTED", "SUCCESS", `Submitted pre-authorization claim ${claim.id} for $${claim.amountClaimed} reimbursement to ${claim.insuranceProvider}`);
        setIsSubmittingClaim(false);
        setClaimPolicyNumber('POL-BCBS-11004');
        setClaimAmount('');
        fetchBillingData(true);
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Claim creation rejected by rules engine.");
      }
    } catch (err: any) {
      console.warn("Offline fallback utilized for claim submission workflow.", err);
      const dummyClaim: InsuranceClaim = {
        id: `CLM-${Math.floor(Math.random() * 900 + 400)}`,
        invoiceId: selectedInvoice.id,
        patientId: selectedInvoice.patientId,
        patientName: selectedInvoice.patientName,
        insuranceProvider: selectedInvoice.insuranceProvider,
        policyNumber: claimPolicyNumber,
        status: "PENDING",
        submittedDate: new Date().toISOString().split('T')[0],
        processedDate: null,
         amountClaimed: claimedCost,
        amountApproved: 0,
        denialReason: null
      };

      setClaims([dummyClaim, ...claims]);

      const refreshedInvoices = invoices.map(i => {
        if (i.id === selectedInvoice.id) {
          return {
            ...i,
            insuranceClaimId: dummyClaim.id
          };
        }
        return i;
      });
      setInvoices(refreshedInvoices);
      const match = refreshedInvoices.find(i => i.id === selectedInvoice.id) || null;
      setSelectedInvoice(match);

      setSuccessMsg("Dispatched claim locally to audit buffer.");
      onLogAction("INSURANCE_CLAIM_SUBMITTED_OFFLINE", "SUCCESS", `Simulated claim dispatch offline for $${claimedCost} on invoice ${selectedInvoice.id}`);
      setIsSubmittingClaim(false);
      setClaimPolicyNumber('POL-BCBS-11004');
      setClaimAmount('');
    } finally {
      setIsLoading(false);
    }
  };

  // Perform a claim status update (audit decision)
  const handleAuditClaimDecision = async (claimId: string, approve: boolean, approvedVal?: number, reason?: string) => {
    setIsLoading(true);
    try {
      const targetClaim = claims.find(c => c.id === claimId);
      if (!targetClaim) return;

      const finalApproved = approve ? (approvedVal || targetClaim.amountClaimed) : 0;
      const finalStatus = approve ? "APPROVED" : "REJECTED";

      const res = await fetch(`/api/billing/claims/${claimId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: finalStatus,
          amountApproved: finalApproved,
          denialReason: approve ? null : (reason || "Clinical documentation criteria unverified.")
        })
      });

      if (res.ok) {
        setSuccessMsg(`Claim status successfully updated to ${finalStatus}.`);
        onLogAction("INSURANCE_CLAIM_AUDITED", "SUCCESS", `Auditor set Claim ${claimId} status to ${finalStatus} with approved payload worth $${finalApproved}`);
        fetchBillingData(true);
      } else {
        throw new Error();
      }
    } catch (err) {
      console.warn("Offline fallback for claim audits.", err);
      // Run local cascade logic
      const targetC = claims.find(c => c.id === claimId);
      if (!targetC) return;

      const finalApproved = approve ? targetC.amountClaimed : 0;
      const finalStatus = approve ? "APPROVED" as const : "REJECTED" as const;

      const updatedClaims = claims.map(c => {
        if (c.id === claimId) {
          return {
            ...c,
            status: finalStatus,
            amountApproved: finalApproved,
            processedDate: new Date().toISOString().split('T')[0],
            denialReason: approve ? null : "Deductibles unmet / documentation discrepancies."
          };
        }
        return c;
      });

      setClaims(updatedClaims);

      // Perform local cascade update on related invoice
      if (approve) {
        const updatedInvs = invoices.map(inv => {
          if (inv.id === targetC.invoiceId) {
            const insCovered = finalApproved;
            const ptOwed = Math.max(0, inv.totalAmount - insCovered - inv.patientPaid);
            return {
              ...inv,
              insuranceCovered: insCovered,
              patientOwed: ptOwed,
              status: ptOwed === 0 ? "PAID" as const : "PARTIAL" as const
            };
          }
          return inv;
        });
        setInvoices(updatedInvs);
        
        // Also inject a payment
        const autoTx: PaymentLedger = {
          id: `TXN-AUTO-${Math.floor(Math.random() * 900 + 100)}`,
          invoiceId: targetC.invoiceId,
          patientId: targetC.patientId,
          patientName: targetC.patientName,
          amount: finalApproved,
          method: "INSURANCE_COPAY",
          date: new Date().toISOString().split('T')[0],
          transactionRef: `INS-${targetC.insuranceProvider.slice(0,4).toUpperCase()}-AUTO`
        };
        setPayments([autoTx, ...payments]);

        const currentMatch = updatedInvs.find(i => i.id === selectedInvoice?.id) || null;
        setSelectedInvoice(currentMatch);
      }

      setSuccessMsg(`Simulated claim review successfully (${finalStatus}).`);
      onLogAction("INSURANCE_CLAIM_AUDITED_OFFLINE", "SUCCESS", `Audited Claim ${claimId} in local state.`);
    } finally {
      setIsLoading(false);
    }
  };

  // Print high fidelity Invoice layout (with automatic frame injection standard)
  const handlePrintInvoice = (inv: Invoice) => {
    onLogAction("BILLING_INVOICE_PRINTED_PDF", "SUCCESS", `Generated itemized high fidelity billing PDF & receipt copy for Patient ${inv.patientName} worth $${inv.totalAmount}`);
    
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) return;

    const pt = CLINICAL_PATIENTS.find(p => p.id === inv.patientId) || { age: 'N/A', gender: 'N/A' };

    const printableHtml = `
      <html>
        <head>
          <title>Invoice - ${inv.id}</title>
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, sans-serif; color: #2d3748; line-height: 1.6; padding: 40px; }
            .header { border-bottom: 3px double #cbd5e0; padding-bottom: 20px; mb-20px; }
            .badge { display: inline-block; padding: 4px 10px; background-color: #edf2f7; color: #4a5568; font-size: 11px; font-weight: bold; border-radius: 4px; text-transform: uppercase; }
            .badge-paid { background-color: #c6f6d5; color: #22543d; }
            .badge-partial { background-color: #feebc8; color: #744210; }
            .badge-unpaid { background-color: #fed7d7; color: #742a2a; }
            .meta-table { width: 100%; border-collapse: collapse; margin: 25px 0; font-size: 13px; }
            .meta-table td { border: 1px solid #e2e8f0; padding: 10px 14px; }
            .lbl { font-weight: bold; background-color: #f7fafc; width: 20%; color: #4a5568; text-transform: uppercase; font-size: 10.5px; }
            .items-table { width: 100%; border-collapse: collapse; margin: 30px 0; font-size: 13px; }
            .items-table th { background-color: #1a365d; color: white; padding: 12px; text-align: left; font-weight: bold; }
            .items-table td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
            .summary-box { width: 45%; margin-left: 55%; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; font-size: 13.5px; }
            .sum-row { display: flex; justify-content: space-between; padding: 10px 14px; border-bottom: 1px solid #f7fafc; }
            .sum-row-total { background-color: #1a365d; color: white; font-weight: bold; font-size: 15px; }
            .footer { margin-top: 60px; border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 11px; color: #718096; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header" style="display: flex; justify-content: space-between; align-items: start;">
            <div>
              <span class="badge">Official Hospital Statement</span>
              <h1 style="margin: 6px 0; font-size: 26px; color: #1a365d; font-weight: 800;">AEGIS HEALTH SYSTEM</h1>
              <p style="margin: 0; font-size: 11px; color: #718096; text-transform: uppercase; letter-spacing: 0.5px;">confidential itemized patient medical statement</p>
            </div>
            <div style="text-align: right;">
              <h3 style="margin: 0; color: #c53030; font-size: 17px;">INVOICE STATEMENT</h3>
              <p style="margin: 4px 0 0 0; font-size: 12px; font-weight: bold; color: #2d3748;">ID: ${inv.id}</p>
              <p style="margin: 2px 0 0 0; font-size: 11px; color: #718096;">Date issued: ${inv.date}</p>
              <div style="margin-top: 8px;" class="badge ${inv.status === 'PAID' ? 'badge-paid' : inv.status === 'PARTIAL' ? 'badge-partial' : 'badge-unpaid'}">
                Status: ${inv.status}
              </div>
            </div>
          </div>

          <table class="meta-table">
            <tr>
              <td class="lbl">Patient Name</td>
              <td style="font-weight: bold; font-size: 14px;">${inv.patientName}</td>
              <td class="lbl">Patient ID</td>
              <td>${inv.patientId}</td>
            </tr>
            <tr>
              <td class="lbl">Carrier Provider</td>
              <td>${inv.insuranceProvider || 'Private Pay'}</td>
              <td class="lbl">Date Due</td>
              <td style="font-weight: 500; color: #c53030;">${inv.dueDate}</td>
            </tr>
            <tr>
              <td class="lbl">Facility Address</td>
              <td colspan="3">Aegis Inpatient Specialty Wing, Suite 404, Metropolitan Sector</td>
            </tr>
          </table>

          <h2 style="font-size: 15px; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; color: #1a365d;">ITEMIZED HEALTHCARE CHARGES</h2>
          <table class="items-table">
            <thead>
              <tr>
                <th style="width: 55%;">Asset / Procedure Description</th>
                <th style="width: 15%; text-align: center;">Quantity</th>
                <th style="width: 15%; text-align: right;">Unit Tariff</th>
                <th style="width: 15%; text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${inv.items.map(it => `
                <tr>
                  <td style="font-weight: 500;">${it.description}</td>
                  <td style="text-align: center; color: #718096;">${it.quantity}</td>
                  <td style="text-align: right;">$${it.unitPrice.toFixed(2)}</td>
                  <td style="text-align: right; font-weight: bold; color: #2d3748;">$${it.amount.toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="summary-box">
            <div class="sum-row">
              <span style="color: #718096;">Gross Statement Total</span>
              <span style="font-weight: bold;">$${inv.totalAmount.toFixed(2)}</span>
            </div>
            <div class="sum-row">
              <span style="color: #718096;">Insurance Covered Amount</span>
              <span style="font-weight: bold; color: #2b6cb0;">-$${inv.insuranceCovered.toFixed(2)}</span>
            </div>
            <div class="sum-row">
              <span style="color: #718096;">Patient Paid To-Date</span>
              <span style="font-weight: bold; color: #2f855a;">-$${inv.patientPaid.toFixed(2)}</span>
            </div>
            <div class="sum-row sum-row-total">
              <span>Patient Responsibility (Owed)</span>
              <span>$${inv.patientOwed.toFixed(2)}</span>
            </div>
          </div>

          <div class="footer">
            <p><strong>HIPAA COMPLIANCE DIRECTIVE:</strong> This itemized financial statement contains Protected Health Information (PHI) subject to safeguards under 45 CFR Parts 160 & 164. Disseminate responsibly. For technical billing claims arbitration, contact Aegis Treasury at billing@aegis-health.org.</p>
            <p style="margin-top: 10px; font-size: 9px; color: #cbd5e0;">AEGIS HEALTH METRIC CODESIGN STATEMENT AUTH ENCRYPTED: ${inv.id}-${inv.patientId}-SEC</p>
          </div>
        </body>
      </html>
    `;

    doc.open();
    doc.write(printableHtml);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 500);
  };

  // Sub-items management helpers for creation panel
  const handleAddLineItemField = () => {
    if (!newItemDesc.trim()) return;
    const itemCharge: InvoiceItem = {
      description: newItemDesc,
      quantity: newItemQty,
      unitPrice: newItemPrice,
      amount: newItemQty * newItemPrice
    };
    setInvoiceItems([...invoiceItems, itemCharge]);
    setNewItemDesc('');
    setNewItemQty(1);
    setNewItemPrice(100);
  };

  const handleRemoveLineItemField = (idx: number) => {
    setInvoiceItems(invoiceItems.filter((_, i) => i !== idx));
  };

  // Apply catalog preset charge to form
  const handleApplyPresetCharge = (desc: string, price: number) => {
    setNewItemDesc(desc);
    setNewItemPrice(price);
  };

  const calculateReportingStats = () => {
    const grossRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const outstandingInvoiced = invoices.reduce((sum, i) => sum + i.patientOwed, 0);
    const pendingInsurance = claims.filter(c => c.status === 'PENDING').reduce((sum, c) => sum + c.amountClaimed, 0);
    
    // Acceptances calculation
    const processedClaims = claims.filter(c => c.status !== 'PENDING');
    const approvedClaims = claims.filter(c => c.status === 'APPROVED');
    const claimApprovalRate = processedClaims.length === 0 
      ? 100 
      : Math.round((approvedClaims.length / processedClaims.length) * 100);

    return {
      grossRevenue,
      outstandingInvoiced,
      pendingInsurance,
      claimApprovalRate
    };
  };

  const stats = calculateReportingStats();

  const filteredInvoices = invoices.filter(inv => {
    const q = searchQuery.toLowerCase();
    return inv.patientName.toLowerCase().includes(q) || 
           inv.id.toLowerCase().includes(q) || 
           inv.status.toLowerCase().includes(q) || 
           inv.insuranceProvider.toLowerCase().includes(q);
  });

  return (
    <div className="bg-[#fdfffe] rounded-xl border border-slate-200/80 shadow-sm p-6 flex flex-col gap-6">
      
      {/* Top Title Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-indigo-500" />
            Billing & Payment Administration
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Generate itemized patient invoices, submit medical insurance plans, allocate copays, view detailed receipts, and track clinical financial reports
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setIsCreatingInvoice(true);
              setActiveTab('invoices');
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Issue Invoice
          </button>
        </div>
      </div>

      {/* Volatile Banner Notification Channels */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-250 text-emerald-800 text-xs rounded-lg flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-[10px] uppercase font-bold text-emerald-600 hover:text-emerald-800">Dismiss</button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-250 text-red-800 text-xs rounded-lg flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-[10px] uppercase font-bold text-red-600 hover:text-red-800">Dismiss</button>
        </div>
      )}

      {/* Modules Toggles and Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-2">
        <button
          onClick={() => { setActiveTab('invoices'); setIsCreatingInvoice(false); }}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border ${
            activeTab === 'invoices' 
              ? 'bg-indigo-50/50 border-indigo-200/85 text-indigo-700 shadow-sm' 
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Invoices Directory ({invoices.length})
        </button>
        <button
          onClick={() => { setActiveTab('claims'); setIsCreatingInvoice(false); }}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border ${
            activeTab === 'claims' 
              ? 'bg-indigo-50/50 border-indigo-200/85 text-indigo-700 shadow-sm' 
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Insurance Claims ({claims.length})
        </button>
        <button
          onClick={() => { setActiveTab('transactions'); setIsCreatingInvoice(false); }}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border ${
            activeTab === 'transactions' 
              ? 'bg-indigo-50/50 border-indigo-200/85 text-indigo-700 shadow-sm' 
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Payments Ledger ({payments.length})
        </button>
        <button
          onClick={() => { setActiveTab('reports'); setIsCreatingInvoice(false); }}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border ${
            activeTab === 'reports' 
              ? 'bg-indigo-50/50 border-indigo-200/85 text-indigo-700 shadow-sm' 
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Financial Insights
        </button>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-6 gap-2 text-xs text-indigo-600 font-bold">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-indigo-600 border-t-transparent" />
          Synchronizing Ledger Databases...
        </div>
      )}

      {/* Main Multi-Stage Renderers */}

      {/* 1. CREATING INVOICE STAGE (FORM) */}
      {isCreatingInvoice && (
        <form onSubmit={handleSaveInvoice} className="bg-slate-50/50 border border-indigo-100 rounded-xl p-5 flex flex-col gap-5 animate-fade-in">
          <div className="flex justify-between items-center pb-3 border-b border-indigo-50">
            <div className="flex items-center gap-2">
              <span className="p-1 px-2.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded">
                Invoice Formulation Stage
              </span>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">HIPAA Certified Cost Scribe</p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreatingInvoice(false)}
              className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject Patient</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              >
                {CLINICAL_PATIENTS.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Default Insurer</label>
              <select
                value={invoiceProvider}
                onChange={(e) => setInvoiceProvider(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              >
                <option value="Private Pay">Private Pay (Uninsured Self)</option>
                <option value="Blue Cross Blue Shield">Blue Cross Blue Shield</option>
                <option value="Aetna">Aetna Healthcare</option>
                <option value="Cigna">Cigna PPO</option>
                <option value="Medicare">Medicare Plan B Surcharge</option>
                <option value="UnitedHealthcare">UnitedHealthcare Elite</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payment Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
              />
            </div>
          </div>

          {/* Sub-form to stack invoice items */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white">
            <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-3">Itemized Hospital Fees</h4>
            
            {/* Quick Presets Catalog */}
            <div className="mb-4">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Fast-Apply Catalog Presets:</span>
              <div className="flex flex-wrap gap-1.5">
                {CHARGE_CATALOG.map((cat, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPresetCharge(cat.description, cat.price)}
                    className="px-2 py-1 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 rounded text-[10px] border border-slate-200/80 font-semibold transition-all"
                  >
                    {cat.description.slice(0, 32)}... (${cat.price})
                  </button>
                ))}
              </div>
            </div>

            {/* Input fields to queue */}
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 border-t border-slate-100 pt-3">
              <div className="sm:col-span-3 flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase">Fee Description / Ward Service</label>
                <input
                  type="text"
                  placeholder="e.g. ICU Standard Room accommodation"
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  className="border rounded p-1.5 text-xs focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(Number(e.target.value))}
                  className="border rounded p-1.5 text-xs focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase">Unit Price ($)</label>
                <input
                  type="number"
                  min="0"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(Number(e.target.value))}
                  className="border rounded p-1.5 text-xs focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleAddLineItemField}
                  className="w-full bg-slate-900 overflow-hidden hover:bg-slate-800 text-white text-xs py-1.5 rounded font-bold transition-all border border-slate-950"
                >
                  Apply Fee
                </button>
              </div>
            </div>

            {/* Active Stacking Output List */}
            <div className="mt-4 border-t border-slate-100 pt-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Itemized Draft:</span>
              {invoiceItems.length === 0 ? (
                <p className="text-xs text-slate-400 italic text-center py-3">No lines logged yet. Capture charges above.</p>
              ) : (
                <div className="flex flex-col gap-2 max-h-[180px] overflow-y-auto pr-1">
                  {invoiceItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
                      <div className="font-semibold block min-w-0 pr-3">
                        <span className="text-slate-800 truncate block">{item.description}</span>
                        <span className="text-slate-400 text-[10px] block mt-0.5">
                          {item.quantity} Unit(s) x ${item.unitPrice} each
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-slate-700">${item.amount}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLineItemField(idx)}
                          className="text-slate-400 hover:text-red-500 p-0.5 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  <div className="flex justify-end border-t border-slate-150 pt-3 pr-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gross Total Code:</span>
                    <strong className="text-sm font-extrabold text-slate-900 ml-2">
                      ${invoiceItems.reduce((sum, item) => sum + item.amount, 0)}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsCreatingInvoice(false)}
              className="px-4 py-2 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-xs font-bold transition-all"
            >
              Discard Draft
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all"
            >
              Generate Bill & Finalize
            </button>
          </div>
        </form>
      )}

      {/* 2. INVOICES DIRECTORY TAB */}
      {activeTab === 'invoices' && !isCreatingInvoice && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left panel: Search list */}
          <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-slate-50/20 overflow-hidden flex flex-col max-h-[600px]">
            <div className="p-3 border-b border-slate-200 bg-white relative">
              <Search className="w-3.5 h-3.5 absolute left-6 top-6 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Patient Name, Status, Provider..."
                className="w-full bg-slate-50 border border-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
              />
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {filteredInvoices.length === 0 ? (
                <div className="text-center py-12 text-slate-450 text-xs italic font-semibold">
                  No matching billing invoice entries captured.
                </div>
              ) : (
                filteredInvoices.map(inv => {
                  const isSel = selectedInvoice?.id === inv.id;
                  return (
                    <button
                      key={inv.id}
                      onClick={() => {
                        setSelectedInvoice(inv);
                        setIsRecordingPayment(false);
                        setIsSubmittingClaim(false);
                      }}
                      className={`w-full p-4 text-left transition-all flex items-start justify-between group ${
                        isSel ? 'bg-indigo-50/40 border-l-4 border-indigo-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          <span className="text-[9px] bg-slate-100 text-slate-600 font-extrabold px-1.5 py-0.5 rounded tracking-wider">
                            {inv.id}
                          </span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wide ${
                            inv.status === 'PAID' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                            inv.status === 'PARTIAL' ? 'bg-orange-50 text-orange-700 border border-orange-100' :
                            'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}>
                            {inv.status}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 truncate">{inv.patientName}</h4>
                        <span className="text-[10px] text-slate-400 font-bold block mt-0.5">{inv.date}</span>
                        <span className="text-[10px] text-slate-500 font-medium block mt-0.5 italic">{inv.insuranceProvider}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-black text-slate-800">${inv.totalAmount}</p>
                        <p className="text-[10px] font-bold text-slate-400 mt-0.5">Owed: ${inv.patientOwed}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right panel: Selected Invoice Detail Overview */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {!selectedInvoice ? (
              <div className="border border-slate-200 border-dashed rounded-xl p-12 text-center text-xs text-slate-400 bg-slate-50/10 italic">
                Select an invoice item from directory to load clinical financial ledger.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl bg-white p-5 flex flex-col gap-5 shadow-sm">
                
                {/* Invoice Title Card */}
                <div className="flex justify-between items-start border-b border-slate-150 pb-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-black text-slate-800">{selectedInvoice.id}</span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                        selectedInvoice.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' :
                        selectedInvoice.status === 'PARTIAL' ? 'bg-orange-100 text-orange-850' :
                        'bg-red-100 text-red-800'
                      }`}>
                        STATUS: {selectedInvoice.status}
                      </span>
                    </div>
                    <h3 className="text-xs font-extrabold text-slate-500 mt-1 uppercase flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" />
                      Patient Profile: {selectedInvoice.patientName}
                    </h3>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handlePrintInvoice(selectedInvoice)}
                      className="p-1.5 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-900 transition-all text-xs flex items-center gap-1 font-bold"
                      title="Print Official Medical Invoice"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      PDF Invoice
                    </button>
                  </div>
                </div>

                {/* Patient Balance Matrix */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-50 border border-slate-150 rounded-lg">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Total Cost</span>
                    <strong className="text-sm font-black text-slate-950 mt-1 block">${selectedInvoice.totalAmount}</strong>
                  </div>

                  <div className="p-3 bg-blue-50/40 border border-blue-100 rounded-lg">
                    <span className="text-[9px] font-bold text-blue-500 uppercase tracking-widest block">Insured Coverage</span>
                    <strong className="text-sm font-black text-blue-850 mt-1 block">-${selectedInvoice.insuranceCovered}</strong>
                    {selectedInvoice.insuranceClaimId ? (
                      <span className="text-[8px] bg-blue-100 text-blue-800 rounded px-1 mt-0.5 inline-block font-extrabold">
                        {selectedInvoice.insuranceClaimId} (APPROVED)
                      </span>
                    ) : (
                      <span className="text-[8px] text-slate-400 font-semibold block mt-0.5">No carrier payouts</span>
                    )}
                  </div>

                  <div className="p-3 bg-emerald-50/40 border border-emerald-100 rounded-lg">
                    <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest block">Patient Paid</span>
                    <strong className="text-sm font-black text-emerald-850 mt-1 block">-${selectedInvoice.patientPaid}</strong>
                  </div>

                  <div className="p-3 bg-rose-50/40 border border-rose-100 rounded-lg">
                    <span className="text-[9px] font-bold text-rose-600 uppercase tracking-widest block">Balance Due</span>
                    <strong className="text-sm font-black text-rose-850 mt-1 block">${selectedInvoice.patientOwed}</strong>
                  </div>
                </div>

                {/* Line charges table detail */}
                <div>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Statement Charge Breakdown</h4>
                  <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200 text-left text-slate-500 font-bold">
                          <th className="p-2 w-[55%]">Service Item</th>
                          <th className="p-2 text-center w-[15%]">Qty</th>
                          <th className="p-2 text-right w-[15%]">Tariff</th>
                          <th className="p-2 text-right w-[15%]">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {selectedInvoice.items.map((it, index) => (
                          <tr key={index}>
                            <td className="p-2.5 font-semibold text-slate-800">{it.description}</td>
                            <td className="p-2.5 text-center text-slate-400">{it.quantity}</td>
                            <td className="p-2.5 text-right text-slate-500">${it.unitPrice}</td>
                            <td className="p-2.5 text-right font-black text-slate-700">${it.amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Sub-Actions Interface: Submit Insurance Claim or Post Payments */}
                <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 bg-slate-50/30 p-3 rounded-lg border border-slate-150">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Aegis Treasury Processing Desk</span>
                    <span className="text-[9px] text-slate-400 font-semibold italic">Process ledger mutations below</span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    
                    {/* Pay outstanding button */}
                    <button
                      disabled={selectedInvoice.patientOwed === 0}
                      onClick={() => {
                        setIsRecordingPayment(true);
                        setIsSubmittingClaim(false);
                      }}
                      className={`flex items-center gap-1 px-3 py-2 border rounded-lg text-xs font-bold transition ${
                        selectedInvoice.patientOwed === 0 
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-emerald-50 border-emerald-150 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                      Record Cash/Card Payment
                    </button>

                    {/* Claims processing dispatcher button */}
                    <button
                      disabled={selectedInvoice.insuranceClaimId !== null}
                      onClick={() => {
                        setIsSubmittingClaim(true);
                        setIsRecordingPayment(false);
                        setClaimAmount(selectedInvoice.totalAmount.toString());
                      }}
                      className={`flex items-center gap-1 px-3 py-2 border rounded-lg text-xs font-bold transition ${
                        selectedInvoice.insuranceClaimId !== null
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-blue-50 border-blue-150 text-blue-800 hover:bg-blue-100'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                      File Insurer Claim
                    </button>
                  </div>

                  {/* PAYMENT INPUT CONSOLE */}
                  {isRecordingPayment && (
                    <form onSubmit={handleRecordPayment} className="bg-white p-3.5 rounded-lg border border-slate-200 animate-slide-in flex flex-col gap-3.5">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 text-emerald-700">
                        <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                        Deposit Direct Patient Payment
                      </h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Settled Sum ($)</label>
                          <input
                            type="number"
                            required
                            max={selectedInvoice.patientOwed}
                            placeholder="e.g. 100"
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="border rounded p-1 text-xs focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Settled Method</label>
                          <select
                            value={payMethod}
                            onChange={(e: any) => setPayMethod(e.target.value)}
                            className="border rounded p-1 text-xs focus:outline-none bg-white font-medium"
                          >
                            <option value="CREDIT_CARD">Credit (Visa/MC)</option>
                            <option value="CASH">Liquid Cash</option>
                            <option value="BANK_TRANSFER">ACH Bank Deposit</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Reference Descriptor</label>
                          <input
                            type="text"
                            placeholder="e.g. VISA-3329A"
                            value={payRef}
                            onChange={(e) => setPayRef(e.target.value)}
                            className="border rounded p-1 text-xs focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 text-xs pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setIsRecordingPayment(false)}
                          className="px-2.5 py-1 text-slate-500 hover:text-slate-700 font-semibold"
                        >
                          Discard
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold"
                        >
                          Post Payment Sum
                        </button>
                      </div>
                    </form>
                  )}

                  {/* INSURANCE CLAIM SUBMISSION CONSOLE */}
                  {isSubmittingClaim && (
                    <form onSubmit={handleSubmitInsuranceClaim} className="bg-white p-3.5 rounded-lg border border-slate-200 animate-slide-in flex flex-col gap-3.5">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 text-blue-700">
                        <Send className="w-3.5 h-3.5 text-blue-600" />
                        Configure Carrier Claims dispatch parameters
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Assoc. Insurer Provider</label>
                          <input
                            type="text"
                            disabled
                            value={selectedInvoice.insuranceProvider}
                            className="border rounded p-1 text-xs bg-slate-50 text-slate-500 cursor-not-allowed font-medium"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Insurer Policy Code</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. POL-88193-BC"
                            value={claimPolicyNumber}
                            onChange={(e) => setClaimPolicyNumber(e.target.value)}
                            className="border rounded p-1 text-xs focus:outline-none font-bold"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Sought Cost Amount ($)</label>
                          <input
                            type="number"
                            required
                            max={selectedInvoice.totalAmount}
                            placeholder="e.g. 3500"
                            value={claimAmount}
                            onChange={(e) => setClaimAmount(e.target.value)}
                            className="border rounded p-1 text-xs focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 text-xs pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setIsSubmittingClaim(false)}
                          className="px-2.5 py-1 text-slate-500 hover:text-slate-700 font-semibold"
                        >
                          Discard
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold"
                        >
                          Dispatch Claims Bundle
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. INSURANCE CLAIMS DIRECTORY TAB */}
      {activeTab === 'claims' && (
        <div className="border border-slate-200 rounded-xl bg-slate-50/10 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider"> Confidentially Logged Claims & Adjudication Pipeline</h3>
            <span className="text-[10px] text-slate-400 font-semibold">Decisions instantly affect Invoice states</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 divide-y divide-slate-100">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase text-[9px] tracking-wider">
                  <th className="p-3">Claim ID</th>
                  <th className="p-3">Matched Invoice</th>
                  <th className="p-3">Subject patient</th>
                  <th className="p-3">Health Carrier Provider</th>
                  <th className="p-3">Policy Account No.</th>
                  <th className="p-3">Sum Claimed</th>
                  <th className="p-3">Approved Sum</th>
                  <th className="p-3">Carrier Status</th>
                  <th className="p-3 text-right">Adjudicate Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 bg-white font-medium">
                {claims.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-10 text-slate-400 italic">No insurance claims filed for active invoice cycles.</td>
                  </tr>
                ) : (
                  claims.map(claim => (
                    <tr key={claim.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-extrabold text-slate-800">{claim.id}</td>
                      <td className="p-3 text-indigo-600 font-semibold">{claim.invoiceId}</td>
                      <td className="p-3 font-bold text-slate-900">{claim.patientName}</td>
                      <td className="p-3 text-slate-500 font-semibold">{claim.insuranceProvider}</td>
                      <td className="p-3 font-mono">{claim.policyNumber}</td>
                      <td className="p-3 font-bold text-slate-700">${claim.amountClaimed}</td>
                      <td className="p-3 font-bold text-emerald-700">${claim.amountApproved}</td>
                      <td className="p-3 text-[10px]">
                        <span className={`px-2 py-0.5 rounded font-black ${
                          claim.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-800 border border-emerald-150' :
                          claim.status === 'REJECTED' ? 'bg-red-50 text-red-850 border border-red-150' :
                          'bg-amber-50 text-amber-800 border border-amber-150'
                        }`}>
                          {claim.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {claim.status === 'PENDING' ? (
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleAuditClaimDecision(claim.id, true)}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAuditClaimDecision(claim.id, false)}
                              className="px-2 py-1 bg-red-650 hover:bg-red-700 text-white rounded text-[10px] font-bold"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-bold uppercase italic">Concluded</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. PAYMENTS LEDGER TAB */}
      {activeTab === 'transactions' && (
        <div className="border border-slate-200 rounded-xl bg-slate-50/10 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Aegis Inpatient Clearing House Ledger Log</h3>
            <span className="text-[10px] text-slate-400 font-semibold">Real-time payment audit trails</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase text-[9px] tracking-wider">
                  <th className="p-3">Reference ID</th>
                  <th className="p-3">Assoc. Bill ID</th>
                  <th className="p-3">Patient subject</th>
                  <th className="p-3">Allocated Amount</th>
                  <th className="p-3">Filing Date</th>
                  <th className="p-3">Payment Method</th>
                  <th className="p-3">Electronic Receipt Descriptor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-medium">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400 italic">No incoming diagnostic or ward payments posted yet.</td>
                  </tr>
                ) : (
                  payments.map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-extrabold text-slate-705">{tx.id}</td>
                      <td className="p-3 text-indigo-600 font-bold">{tx.invoiceId}</td>
                      <td className="p-3 font-bold text-slate-900">{tx.patientName}</td>
                      <td className="p-3 font-black text-emerald-700">${tx.amount}</td>
                      <td className="p-3 text-slate-450">{tx.date}</td>
                      <td className="p-3">
                        <span className="flex items-center gap-1.5 font-bold">
                          {tx.method === 'INSURANCE_COPAY' ? (
                            <span className="p-1 px-1.5 bg-sky-50 text-sky-700 text-[10px] rounded border border-sky-100 uppercase tracking-widest leading-none">Insurer Payout</span>
                          ) : (
                            <span className="p-1 px-1.5 bg-purple-50 text-purple-700 text-[10px] rounded border border-purple-100 uppercase tracking-widest leading-none">{tx.method}</span>
                          )}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-slate-450 text-[10px]">{tx.transactionRef}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. METRIC ANALYTICAL REPORT STATS */}
      {activeTab === 'reports' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          
          {/* Bento-grid counters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex gap-4 items-center shadow-xs">
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block tracking-wider">Gross Revenue Received</span>
                <strong className="text-lg font-black text-slate-900 block mt-0.5">${stats.grossRevenue}</strong>
              </div>
            </div>

            <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 flex gap-4 items-center shadow-xs">
              <div className="p-2.5 bg-rose-600 text-white rounded-xl">
                <DollarSign className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block tracking-wider">Outstanding Invoiced Debt</span>
                <strong className="text-lg font-black text-slate-900 block mt-0.5">${stats.outstandingInvoiced}</strong>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-4 items-center shadow-xs">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block tracking-wider">Pending Carrier Claims</span>
                <strong className="text-lg font-black text-slate-900 block mt-0.5">${stats.pendingInsurance}</strong>
              </div>
            </div>

            <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 flex gap-4 items-center shadow-xs">
              <div className="p-2.5 bg-purple-600 text-white rounded-xl">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block tracking-wider">Reimbursement Approval Rate</span>
                <strong className="text-lg font-black text-slate-900 block mt-0.5">{stats.claimApprovalRate}%</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Custom SVG Revenue Share Line Chart - Clean and elegant with no heavy dependencies */}
            <div className="p-5 border border-slate-200 rounded-xl bg-white flex flex-col gap-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">Payments Allocation Ledger Distribution</h4>
                <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">Clearing-House Audit</span>
              </div>
              
              <div className="h-44 w-full relative flex items-end justify-around border-b border-l border-slate-200/90 pt-8 pb-1 px-4">
                <div className="absolute top-2 left-3 bg-indigo-50 border border-indigo-100 rounded p-1.5 text-[9px] text-indigo-700 font-semibold leading-relaxed">
                  Total Volume logged: ${stats.grossRevenue} in liquid transitions
                </div>

                {/* SVG Visual Bars */}
                {(() => {
                  const ccSum = payments.filter(p => p.method === 'CREDIT_CARD').reduce((s, p) => s + p.amount, 0);
                  const achSum = payments.filter(p => p.method === 'BANK_TRANSFER').reduce((s, p) => s + p.amount, 0);
                  const cashSum = payments.filter(p => p.method === 'CASH').reduce((s, p) => s + p.amount, 0);
                  const insSum = payments.filter(p => p.method === 'INSURANCE_COPAY').reduce((s, p) => s + p.amount, 0);

                  const maxAmount = Math.max(ccSum, achSum, cashSum, insSum, 1);

                  const barData = [
                    { label: 'Card Payouts', value: ccSum, color: 'bg-indigo-600' },
                    { label: 'Bank (ACH)', value: achSum, color: 'bg-emerald-600' },
                    { label: 'Liquid Cash', value: cashSum, color: 'bg-purple-650' },
                    { label: 'Insurance (Rx)', value: insSum, color: 'bg-sky-600' }
                  ];

                  return barData.map((bar, i) => {
                    const pct = (bar.value / maxAmount) * 100;
                    return (
                      <div key={i} className="flex flex-col items-center gap-2 group w-1/4">
                        <div className="text-[10px] font-bold text-slate-800 transition duration-150 group-hover:-translate-y-0.5">${bar.value}</div>
                        <div className="w-8 sm:w-12 bg-slate-100 rounded-t-md overflow-hidden relative" style={{ height: '90px' }}>
                          <div 
                            className={`absolute bottom-0 left-0 w-full rounded-t-md ${bar.color} transition-all duration-500`}
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <div className="text-[10px] font-bold text-slate-500 truncate text-center max-w-full">{bar.label}</div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Custom SVG Claims acceptance chart */}
            <div className="p-5 border border-slate-200 rounded-xl bg-white flex flex-col gap-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">Claims Processing and Acceptance Summary</h4>
                <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase">Audits Completed</span>
              </div>

              <div className="flex flex-col justify-center flex-1 gap-4">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-500">Claims Concluded Ratio:</span>
                  <span className="font-extrabold text-slate-800">
                    {claims.filter(c => c.status !== 'PENDING').length} of {claims.length} claims cleared
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {['APPROVED', 'PENDING', 'REJECTED'].map((status) => {
                    const count = claims.filter(c => c.status === status).length;
                    const pct = claims.length === 0 ? 0 : Math.round((count / claims.length) * 100);
                    const color = status === 'APPROVED' ? 'bg-emerald-500' : status === 'PENDING' ? 'bg-amber-500' : 'bg-red-500';
                    const textColor = status === 'APPROVED' ? 'text-emerald-700 font-extrabold' : status === 'PENDING' ? 'text-amber-700 font-extrabold' : 'text-red-700 font-extrabold';

                    return (
                      <div key={status} className="flex flex-col gap-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-bold text-slate-400 tracking-wider uppercase">{status} ({count})</span>
                          <span className={textColor}>{pct}%</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color} rounded-full transition-all duration-300`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}
