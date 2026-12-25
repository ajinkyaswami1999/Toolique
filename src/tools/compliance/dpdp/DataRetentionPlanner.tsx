import { useState, useMemo } from 'react';
import ComplianceDisclaimer from '../../../components/compliance/ComplianceDisclaimer';
import { addDays, addMonths, diffYMD, formatISODate, parseISODate, todayInTimeZone } from '../../../utils/dates';
import {
  Calendar,
  Clock,
  HardDrive,
  FileCheck,
  Copy,
  Check
} from 'lucide-react';

interface StatutorySchedule {
  id: string;
  category: string;
  name: string;
  statute: string;
  mandatoryYears: number;
  mandatoryDays?: number;
  triggerEvent: string;
  disposalMethod: string;
}

// Minimum retention periods (not disposal deadlines). Verify each against the current official text.
const STATUTORY_SCHEDULES: StatutorySchedule[] = [
  {
    id: 'cert_in_logs',
    category: 'Cybersecurity Logs',
    name: 'Logs of all ICT systems',
    statute: 'CERT-In Directions u/s 70B(6) IT Act, 28 Apr 2022, para (iv)',
    mandatoryYears: 0,
    mandatoryDays: 180,
    triggerEvent: 'Rolling 180 days, maintained within Indian jurisdiction',
    disposalMethod: 'Minimum period only; retain longer where other law (e.g. DPDP Rules: 1 year) or an investigation requires'
  },
  {
    id: 'dpdp_logs',
    category: 'DPDP Privacy',
    name: 'Personal data, associated traffic data and other logs of processing',
    statute: 'DPDP Rules 2025, Rules 6(1)(e) and 8(3) (Seventh Schedule purposes)',
    mandatoryYears: 1,
    triggerEvent: 'Minimum one year from the date of processing',
    disposalMethod: 'Erase after the minimum period unless other law requires longer retention'
  },
  {
    id: 'dpdp_inactive',
    category: 'DPDP Privacy',
    name: 'Large e-commerce / online gaming / social media platforms (Third Schedule)',
    statute: 'DPDP Rules 2025, Rule 8(1)-(2) and Third Schedule',
    mandatoryYears: 3,
    triggerEvent: 'Three years from the Data Principal last approaching the fiduciary or exercising rights (or commencement of the rules, if later)',
    disposalMethod: 'Erase unless retention is required by law; inform the Data Principal at least 48 hours before erasure'
  },
  {
    id: 'pmla_kyc',
    category: 'Financial & KYC',
    name: 'Customer Due Diligence (CDD) & KYC Records',
    statute: 'PMLA 2002 § 12 & RBI KYC Master Direction 2016',
    mandatoryYears: 5,
    triggerEvent: 'Identity records: 5 years after the business relationship ends / account is closed (transaction records: 5 years from the transaction)',
    disposalMethod: 'Secure deletion once no longer required by law or an investigation'
  },
  {
    id: 'it_books',
    category: 'Tax & Invoicing',
    name: 'Books of Accounts & GST Records',
    statute: 'CGST Act 2017 § 36 (72 months from due date of annual return); income-tax law (verify under the Income-tax Act, 2025)',
    mandatoryYears: 6,
    triggerEvent: 'GST: from the due date of the annual return for the year; extend if any proceeding is pending',
    disposalMethod: 'Controlled digital destruction after the longest applicable period'
  },
  {
    id: 'companies_act',
    category: 'Corporate Governance',
    name: 'Books of Account',
    statute: 'Companies Act 2013 § 128(5)',
    mandatoryYears: 8,
    triggerEvent: 'Eight financial years immediately preceding the current financial year',
    disposalMethod: 'Board-approved archival / secure electronic disposal'
  },
  {
    id: 'epf_records',
    category: 'Human Resources',
    name: 'PF and employee records',
    statute: 'EPF & MP Act 1952 / Code on Social Security 2020 (verify with the current text)',
    mandatoryYears: 5,
    triggerEvent: 'Indicative period - confirm the applicable provision',
    disposalMethod: 'HR confidential electronic document destruction'
  }
];

export default function DataRetentionPlanner() {
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('cert_in_logs');
  const [creationDate, setCreationDate] = useState<string>(() => formatISODate(addMonths(todayInTimeZone(), -6)));
  const [recordIdentifier, setRecordIdentifier] = useState<string>('LOG_ARCHIVE_PROD_2026_Q2.tar.gz');
  const [authorizedOfficer, setAuthorizedOfficer] = useState<string>('Suresh Narayanan, Chief Data Officer');
  const [companyName, setCompanyName] = useState<string>('Apex Cloud Services Pvt Ltd');
  const [copiedCert, setCopiedCert] = useState<boolean>(false);

  const selectedSchedule = useMemo(() => {
    return STATUTORY_SCHEDULES.find(s => s.id === selectedScheduleId) || STATUTORY_SCHEDULES[0];
  }, [selectedScheduleId]);

  const retentionCalculation = useMemo(() => {
    const created = parseISODate(creationDate);
    if (!created) return null;

    const expiry = selectedSchedule.mandatoryDays
      ? addDays(created, selectedSchedule.mandatoryDays)
      : addMonths(created, selectedSchedule.mandatoryYears * 12);

    const diff = diffYMD(todayInTimeZone(), expiry);
    const daysRemaining = diff.negative ? -diff.totalDays : diff.totalDays;

    return {
      created,
      expiry,
      expiryISO: formatISODate(expiry),
      isExpired: daysRemaining <= 0,
      daysRemaining
    };
  }, [creationDate, selectedSchedule]);

  const destructionCertificateText = useMemo(() => {
    const todayStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const expiryStr = retentionCalculation ? retentionCalculation.expiryISO : 'N/A';

    return `DRAFT RECORD OF DATA DESTRUCTION
(Section 8(7), Digital Personal Data Protection Act, 2023; retention basis: ${selectedSchedule.statute})

1. RECORD SPECIFICATION:
   - Data Artifact Name: ${recordIdentifier}
   - Record Category: ${selectedSchedule.name}
   - Applicable Legal Mandate: ${selectedSchedule.statute}
   - Ingestion / Record Creation Date: ${creationDate}
   - Minimum Retention Period Ended On: ${expiryStr}

2. ATTESTATION OF PURPOSE FULFILLMENT:
   I confirm that the specified purpose of the personal data in the above record is no longer being served (or consent has been withdrawn), that every minimum retention period applicable under law has ended, and that no audit, legal hold, investigation or court order requires its retention.

3. METHOD OF DESTRUCTION & SANITIZATION:
   Method used: [describe the actual sanitisation method, e.g. cryptographic erasure / overwrite, and backups covered]
   Data Processors instructed to erase: [list, as required by s.8(7)(b)]

Executed on this ${todayStr} at India.

____________________________________
SIGNATURE OF AUTHORIZED DPO / OFFICER
Name: ${authorizedOfficer}
Organization: ${companyName}`;
  }, [recordIdentifier, selectedSchedule, creationDate, retentionCalculation, authorizedOfficer, companyName]);

  const handleCopy = () => {
    void navigator.clipboard.writeText(destructionCertificateText);
    setCopiedCert(true);
    setTimeout(() => setCopiedCert(false), 2000);
  };

  return (
    <div className="space-y-6">
      <ComplianceDisclaimer sources="the DPDP Act 2023 s.8(7), DPDP Rules 2025 (Rules 6, 8; commence 18 months after 13 Nov 2025), CERT-In Directions of 28 Apr 2022 and other laws listed. Periods shown are minimum retention periods; sector-specific laws may require longer" />
      {/* Top Action Toolbar */}
      <div className="bg-gradient-to-r from-teal-500/10 via-blue-500/10 to-indigo-500/10 border border-teal-500/20 dark:border-teal-500/30 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-500/20 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>DPDP &sect; 8(7) Retention &amp; Erasure Planner</span>
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-300 dark:border-teal-800">
              CERT-In &bull; Income Tax &bull; PMLA Retention Schedules
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1: Schedule Selector & Parameters */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Clock className="w-4 h-4 text-teal-500" />
            Retention Basis
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Select Indian Regulatory Mandate
              </label>
              <select
                value={selectedScheduleId}
                onChange={(e) => setSelectedScheduleId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {STATUTORY_SCHEDULES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.statute})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Record Creation / Trigger Event Date
              </label>
              <input
                type="date"
                value={creationDate}
                onChange={(e) => setCreationDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <p className="text-[11px] text-slate-500 mt-1 italic">{selectedSchedule.triggerEvent}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Record Artifact Name / Storage Bucket
              </label>
              <input
                type="text"
                value={recordIdentifier}
                onChange={(e) => setRecordIdentifier(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Certifying Officer & Role
                </label>
                <input
                  type="text"
                  value={authorizedOfficer}
                  onChange={(e) => setAuthorizedOfficer(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Entity Name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Center: Live Timetable & Status */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-teal-500" />
              Retention Timetable & Disposal Status
            </h3>

            {retentionCalculation && (
              <div className="space-y-3">
                <div className={`p-4 rounded-xl border ${
                  retentionCalculation.isExpired
                    ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                }`}>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Retention Status
                  </div>
                  <div className={`text-xl font-black mt-1 ${
                    retentionCalculation.isExpired ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {retentionCalculation.isExpired ? 'MINIMUM PERIOD ENDED' : 'ACTIVE RETENTION PERIOD'}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {retentionCalculation.isExpired
                      ? 'Minimum retention period has ended. Erase under DPDP § 8(7) once the purpose is no longer served, unless another law or a legal hold requires retention.'
                      : `${retentionCalculation.daysRemaining} days remaining in the minimum retention period.`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400">Creation Date:</span>
                    <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                      {creationDate}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400">Earliest Disposal Date:</span>
                    <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                      {retentionCalculation.expiryISO}
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Prescribed Disposal Standard:</span>
                  <p className="text-slate-600 dark:text-slate-400">{selectedSchedule.disposalMethod}</p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
            Mandate: {selectedSchedule.statute}
          </div>
        </div>

        {/* Right: Certificate of Data Destruction Draft */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <FileCheck className="w-4 h-4 text-teal-500" />
                Certificate of Destruction
              </label>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors"
              >
                {copiedCert ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCert ? 'Copied' : 'Copy'}
              </button>
            </div>
            <textarea
              readOnly
              rows={16}
              value={destructionCertificateText}
              className="w-full p-3 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-900 text-slate-200 focus:outline-none"
            />
          </div>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span>Draft record - complete before signing</span>
          </div>
        </div>
      </div>
    </div>
  );
}
