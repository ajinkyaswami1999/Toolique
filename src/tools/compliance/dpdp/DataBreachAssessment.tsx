import { useState, useMemo } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Copy,
  Check,
  Building,
  Users,
  Scale,
  Clock
} from 'lucide-react';
import ComplianceDisclaimer from '../../../components/compliance/ComplianceDisclaimer';
import { computeBreachDeadlines, relevantScheduleItems, DPDP_PENALTY_SCHEDULE } from './breachRules';

const inputCls = 'w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white';
const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';

function orPlaceholder(value: string, placeholder: string) {
  return value.trim() ? value.trim() : `[${placeholder}]`;
}

export default function DataBreachAssessment() {
  const [activeTab, setActiveTab] = useState<'assessment' | 'dpbi_notice' | 'user_notice'>('assessment');

  // Breach facts (all user supplied)
  const [orgName, setOrgName] = useState<string>('');
  const [awareAt, setAwareAt] = useState<string>('');
  const [occurredAt, setOccurredAt] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [affectedUsers, setAffectedUsers] = useState<string>('');
  const [dataCategories, setDataCategories] = useState<string>('');
  const [whatHappened, setWhatHappened] = useState<string>('');
  const [likelyImpact, setLikelyImpact] = useState<string>('');
  const [measuresTaken, setMeasuresTaken] = useState<string>('');
  const [principalActions, setPrincipalActions] = useState<string>('');
  const [contactDetails, setContactDetails] = useState<string>('');

  const [hasFinancialData, setHasFinancialData] = useState<boolean>(false);
  const [hasAadhaarOrBiometrics, setHasAadhaarOrBiometrics] = useState<boolean>(false);
  const [hasChildrenData, setHasChildrenData] = useState<boolean>(false);
  const [wasDataEncrypted, setWasDataEncrypted] = useState<boolean>(false);
  const [safeguardGapSuspected, setSafeguardGapSuspected] = useState<boolean>(false);
  const [notificationsDelayed, setNotificationsDelayed] = useState<boolean>(false);
  const [copiedDraft, setCopiedDraft] = useState<boolean>(false);

  const deadlines = useMemo(() => computeBreachDeadlines(awareAt), [awareAt]);

  const scheduleItems = useMemo(
    () => relevantScheduleItems({ hasFinancialData, hasAadhaarOrBiometrics, hasChildrenData, wasDataEncrypted, safeguardGapSuspected, notificationsDelayed }),
    [hasFinancialData, hasAadhaarOrBiometrics, hasChildrenData, wasDataEncrypted, safeguardGapSuspected, notificationsDelayed]
  );

  const sensitivityNotes = useMemo(
    () =>
      [
        hasFinancialData && 'financial / payment information',
        hasAadhaarOrBiometrics && 'Aadhaar numbers or biometric data (also consider UIDAI / Aadhaar Act obligations)',
        hasChildrenData && "children's personal data",
      ].filter(Boolean) as string[],
    [hasFinancialData, hasAadhaarOrBiometrics, hasChildrenData]
  );

  const affectedLabel = affectedUsers.trim() ? `${Number(affectedUsers).toLocaleString('en-IN')} (estimated)` : '[number of affected Data Principals]';

  // Draft intimation to the Board (Rule 7(2))
  const dpbiNoticeText = useMemo(() => {
    return `DRAFT INTIMATION OF PERSONAL DATA BREACH TO THE DATA PROTECTION BOARD OF INDIA
(Section 8(6), Digital Personal Data Protection Act, 2023 read with Rule 7, DPDP Rules, 2025)
Use the form / channel specified by the Board. This draft is a starting point only.

PART A - INITIAL INTIMATION (without delay, Rule 7(2)(a))
1. Data Fiduciary: ${orPlaceholder(orgName, 'legal name of Data Fiduciary')}
2. Date/time of becoming aware: ${orPlaceholder(awareAt.replace('T', ' '), 'date and time')}
3. Date/time of occurrence (if known): ${orPlaceholder(occurredAt.replace('T', ' '), 'date and time or "under investigation"')}
4. Location of occurrence: ${orPlaceholder(location, 'systems / location')}
5. Nature and extent of the breach: ${orPlaceholder(whatHappened, 'description of the breach')}
6. Affected Data Principals: ${affectedLabel}
7. Categories of personal data involved: ${orPlaceholder(dataCategories, 'categories of personal data')}${sensitivityNotes.length ? `\n   Includes: ${sensitivityNotes.join('; ')}` : ''}
8. Encryption / protection status: ${wasDataEncrypted ? 'Data was encrypted (state algorithm and whether keys were compromised)' : '[state whether data was encrypted or otherwise protected]'}
9. Likely impact: ${orPlaceholder(likelyImpact, 'likely impact on Data Principals')}

PART B - DETAILED REPORT (within 72 hours of becoming aware, Rule 7(2)(b))${deadlines.boardDetailedReportDue ? `\n   Due by: ${deadlines.boardDetailedReportDue.replace('T', ' ')} (local time)` : ''}
1. Updated and detailed description of the breach: [update]
2. Broad facts, circumstances and reasons leading to the breach: [update]
3. Measures implemented or proposed to mitigate risk: ${orPlaceholder(measuresTaken, 'mitigation measures')}
4. Findings regarding the person who caused the breach (if known): [update]
5. Remedial measures taken to prevent recurrence: [update]
6. Report on intimations given to affected Data Principals: [dates, channel, number notified]

Submitted on behalf of ${orPlaceholder(orgName, 'Data Fiduciary')}
Name / designation / contact of authorised person: ${orPlaceholder(contactDetails, 'contact details')}`;
  }, [orgName, awareAt, occurredAt, location, whatHappened, affectedLabel, dataCategories, sensitivityNotes, wasDataEncrypted, likelyImpact, deadlines, measuresTaken, contactDetails]);

  // Draft intimation to each affected Data Principal (Rule 7(1))
  const userNoticeText = useMemo(() => {
    return `NOTICE OF PERSONAL DATA BREACH
(Section 8(6), Digital Personal Data Protection Act, 2023 read with Rule 7(1), DPDP Rules, 2025)

Dear [Name],

We are informing you of a personal data breach at ${orPlaceholder(orgName, 'organisation name')} that involves your personal data.

1. Description of the breach (nature, extent, timing and location):
${orPlaceholder(whatHappened, 'what happened')}
Occurred: ${orPlaceholder(occurredAt.replace('T', ' '), 'date/time or "under investigation"')} | Location: ${orPlaceholder(location, 'location / system')}
Personal data involved: ${orPlaceholder(dataCategories, 'categories of your personal data')}

2. Consequences relevant to you that are likely to arise:
${orPlaceholder(likelyImpact, 'likely consequences')}

3. Measures we have implemented or are implementing to mitigate risk:
${orPlaceholder(measuresTaken, 'mitigation measures')}

4. Safety measures you may take:
${orPlaceholder(principalActions, 'e.g. change passwords, watch for phishing / OTP requests')}

5. Contact for queries:
${orPlaceholder(contactDetails, 'name and contact details of person who can respond on behalf of the Data Fiduciary')}`;
  }, [orgName, whatHappened, occurredAt, location, dataCategories, likelyImpact, measuresTaken, principalActions, contactDetails]);

  const copyText = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  const tabBtn = (id: typeof activeTab) =>
    `flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
      activeTab === id ? 'bg-red-600 text-white shadow-md shadow-red-600/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  const checkbox = (checked: boolean, set: (v: boolean) => void, label: string) => (
    <label className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => set(e.target.checked)} className="w-4 h-4 rounded text-red-600" />
      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{label}</span>
    </label>
  );

  return (
    <div className="space-y-6">
      <ComplianceDisclaimer sources="the Digital Personal Data Protection Act, 2023 (s.8(6), s.33 and Schedule) and Rule 7 of the DPDP Rules, 2025 (Rule 7 commences 18 months after notification on 13 Nov 2025)" />

      {/* Banner */}
      <div className="bg-gradient-to-r from-red-500/10 via-amber-500/10 to-blue-500/10 border border-red-500/20 dark:border-red-500/30 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>DPDP Act s.8(6) breach intimation helper</span>
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button onClick={() => setActiveTab('assessment')} className={tabBtn('assessment')}>
          <Scale className="w-4 h-4" />
          Breach Facts &amp; Obligations
        </button>
        <button onClick={() => setActiveTab('dpbi_notice')} className={tabBtn('dpbi_notice')}>
          <Building className="w-4 h-4" />
          Draft Board Intimation
        </button>
        <button onClick={() => setActiveTab('user_notice')} className={tabBtn('user_notice')}>
          <Users className="w-4 h-4" />
          Draft Data Principal Notice
        </button>
      </div>

      {/* TAB 1: FACTS & OBLIGATIONS */}
      {activeTab === 'assessment' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              Breach Facts
            </h3>

            <div className="space-y-3">
              <div>
                <label className={labelCls}>Data Fiduciary legal name</label>
                <input type="text" value={orgName} onChange={(e) => setOrgName(e.target.value)} className={inputCls} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Became aware at</label>
                  <input type="datetime-local" value={awareAt} onChange={(e) => setAwareAt(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Occurred at (if known)</label>
                  <input type="datetime-local" value={occurredAt} onChange={(e) => setOccurredAt(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Location / systems affected</label>
                <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Number of affected Data Principals (estimate)</label>
                <input type="number" min="0" value={affectedUsers} onChange={(e) => setAffectedUsers(e.target.value)} className={`${inputCls} font-mono`} />
              </div>
              <div>
                <label className={labelCls}>Categories of personal data involved</label>
                <input type="text" value={dataCategories} onChange={(e) => setDataCategories(e.target.value)} placeholder="e.g. names, phone numbers, delivery addresses" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>What happened (nature and extent)</label>
                <textarea rows={3} value={whatHappened} onChange={(e) => setWhatHappened(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Likely impact / consequences for Data Principals</label>
                <textarea rows={2} value={likelyImpact} onChange={(e) => setLikelyImpact(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Mitigation measures taken or proposed</label>
                <textarea rows={2} value={measuresTaken} onChange={(e) => setMeasuresTaken(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Safety steps Data Principals can take</label>
                <textarea rows={2} value={principalActions} onChange={(e) => setPrincipalActions(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Contact person / details for queries</label>
                <input type="text" value={contactDetails} onChange={(e) => setContactDetails(e.target.value)} className={inputCls} />
              </div>

              <div className="space-y-2 pt-2">
                {checkbox(hasFinancialData, setHasFinancialData, 'Includes financial or payment information')}
                {checkbox(hasAadhaarOrBiometrics, setHasAadhaarOrBiometrics, 'Includes Aadhaar numbers or biometric data')}
                {checkbox(hasChildrenData, setHasChildrenData, "Includes children's personal data")}
                {checkbox(wasDataEncrypted, setWasDataEncrypted, 'Data was encrypted and keys were not compromised')}
                {checkbox(safeguardGapSuspected, setSafeguardGapSuspected, 'A gap in reasonable security safeguards (s.8(5)) is suspected')}
                {checkbox(notificationsDelayed, setNotificationsDelayed, 'Intimation to the Board or Data Principals was delayed or not made')}
              </div>
            </div>
          </div>

          {/* Right: Obligations */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Notification obligations</span>

            <div className="p-4 rounded-xl border bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-300 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider">Board &amp; Data Principal intimation</div>
              <div className="text-xl font-black">REQUIRED FOR EVERY PERSONAL DATA BREACH</div>
              <p className="text-[11px]">
                Section 8(6) requires intimation to the Data Protection Board and to each affected Data Principal. The Act sets no severity,
                volume or encryption threshold.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex gap-2"><Clock className="w-4 h-4 shrink-0 text-amber-500" /> Each affected Data Principal: without delay (Rule 7(1)), through their user account or registered mode of communication.</li>
              <li className="flex gap-2"><Clock className="w-4 h-4 shrink-0 text-amber-500" /> Board, initial intimation: without delay (Rule 7(2)(a)).</li>
              <li className="flex gap-2"><Clock className="w-4 h-4 shrink-0 text-amber-500" />
                <span>
                  Board, detailed report: within 72 hours of becoming aware, or a longer period allowed by the Board on written request (Rule 7(2)(b)).
                  {deadlines.boardDetailedReportDue && (
                    <strong className="block mt-1">
                      Due by {deadlines.boardDetailedReportDue.replace('T', ' ')}
                      {deadlines.hoursRemaining !== null && (deadlines.hoursRemaining >= 0 ? ` (${deadlines.hoursRemaining} h remaining)` : ' (deadline passed)')}
                    </strong>
                  )}
                </span>
              </li>
              <li className="flex gap-2"><Clock className="w-4 h-4 shrink-0 text-amber-500" /> Also check sectoral duties, e.g. CERT-In reporting within 6 hours for listed cyber incidents and RBI / UIDAI reporting where applicable.</li>
            </ul>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase">Schedule penalty ceilings potentially engaged</div>
              {scheduleItems.length === 0 ? (
                <p className="text-[11px] text-slate-500">No item flagged from the facts entered. Tick the relevant boxes if safeguards or notifications were deficient.</p>
              ) : (
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {scheduleItems.map((s) => (
                    <li key={s.item}>Item {s.item} ({s.provision}): {s.description} - up to <strong>{s.maxLabel}</strong></li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-slate-500">
                These are statutory maximums, not estimates. The Board decides any penalty after an inquiry, having regard to the factors in s.33(2)
                (nature, gravity and duration, type of data, repetitive nature, gains or losses, mitigation steps, proportionality).
              </p>
            </div>

            <details className="text-[11px] text-slate-500">
              <summary className="cursor-pointer font-semibold">Full Schedule to s.33 (maximum penalties)</summary>
              <ul className="mt-2 space-y-1">
                {DPDP_PENALTY_SCHEDULE.map((s) => (
                  <li key={s.item}>Item {s.item} ({s.provision}): {s.description} - {s.maxLabel}</li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      )}

      {/* TAB 2: BOARD INTIMATION */}
      {activeTab === 'dpbi_notice' && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building className="w-4 h-4 text-blue-500" />
              Draft intimation to the Data Protection Board of India
            </h3>
            <button onClick={() => copyText(dpbiNoticeText)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors">
              {copiedDraft ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedDraft ? 'Copied' : 'Copy Draft'}
            </button>
          </div>
          <p className="text-[11px] text-slate-500">Fields in [brackets] are missing. Complete them in the Breach Facts tab or edit after copying.</p>
          <textarea readOnly rows={20} value={dpbiNoticeText} className="w-full p-4 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-900 text-slate-100 focus:outline-none leading-relaxed" />
        </div>
      )}

      {/* TAB 3: DATA PRINCIPAL NOTICE */}
      {activeTab === 'user_notice' && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-500" />
              Draft intimation to affected Data Principals (Rule 7(1))
            </h3>
            <button onClick={() => copyText(userNoticeText)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors">
              {copiedDraft ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedDraft ? 'Copied' : 'Copy Draft'}
            </button>
          </div>
          <p className="text-[11px] text-slate-500">Fields in [brackets] are missing. Complete them in the Breach Facts tab or edit after copying.</p>
          <textarea readOnly rows={20} value={userNoticeText} className="w-full p-4 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-900 text-slate-100 focus:outline-none leading-relaxed" />
        </div>
      )}
    </div>
  );
}
