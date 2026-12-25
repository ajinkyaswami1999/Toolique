import { useState, useMemo } from 'react';
import ComplianceDisclaimer from '../../../components/compliance/ComplianceDisclaimer';
import { DPDP_PENALTY_SCHEDULE } from './breachRules';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  Copy,
  Check,
  Scale,
  Building
} from 'lucide-react';

interface AssessmentQuestion {
  id: string;
  pillar: string;
  title: string;
  requirement: string;
  statutoryRef: string;
  riskIfMissing: 'Critical' | 'High' | 'Medium';
}

const DPDP_PILLARS: AssessmentQuestion[] = [
  {
    id: 'p1_notice',
    pillar: '1. Notice & Transparency',
    title: 'Itemized & Standalone Section 5 Notice',
    requirement: 'Notice is presented prior to or at the time of seeking consent, itemizing the personal data sought and specific purpose of processing in clear and plain language.',
    statutoryRef: 'Section 5(1)',
    riskIfMissing: 'Critical'
  },
  {
    id: 'p1_lang',
    pillar: '1. Notice & Transparency',
    title: 'Multi-Lingual Delivery (8th Schedule)',
    requirement: 'Data Principals have the option to access the consent notice and grievance redressal in English or any of the 22 languages specified in the Eighth Schedule of the Constitution.',
    statutoryRef: 'Section 5(3)',
    riskIfMissing: 'High'
  },
  {
    id: 'p2_consent',
    pillar: '2. Consent Architecture',
    title: 'Unbundled & Affirmative Consent',
    requirement: 'Consent is free, specific, informed, unconditional, and unambiguous with a clear affirmative action. No pre-ticked boxes or bundled terms.',
    statutoryRef: 'Section 6(1)',
    riskIfMissing: 'Critical'
  },
  {
    id: 'p2_withdraw',
    pillar: '2. Consent Architecture',
    title: 'Consent Withdrawal with Equal Ease',
    requirement: 'Data Principals can withdraw consent as easily as it was given, with immediate cessation of data processing unless required by other law.',
    statutoryRef: 'Section 6(4)',
    riskIfMissing: 'High'
  },
  {
    id: 'p3_child',
    pillar: '3. Children & Persons with Disability',
    title: 'Verifiable Parental Consent (VPC)',
    requirement: 'Verifiable consent of the parent or lawful guardian is obtained before processing personal data of any individual below 18 years of age.',
    statutoryRef: 'Section 9(1)',
    riskIfMissing: 'Critical'
  },
  {
    id: 'p3_track',
    pillar: '3. Children & Persons with Disability',
    title: 'No Tracking / Behavioural Monitoring of Children',
    requirement: 'No tracking or behavioural monitoring of children and no targeted advertising directed at children (subject to exemptions notified under Rule 12 / Fourth Schedule), and no processing likely to cause a detrimental effect on a child\'s well-being (s.9(2)).',
    statutoryRef: 'Section 9(2)-(3)',
    riskIfMissing: 'Critical'
  },
  {
    id: 'p4_rights',
    pillar: '4. Data Principal Rights',
    title: 'Right to Access & Correction Workflow',
    requirement: 'Automated or human workflows are active to provide summaries of personal data processed and facilitate correction, completion, or updating.',
    statutoryRef: 'Sections 11 & 12',
    riskIfMissing: 'High'
  },
  {
    id: 'p4_erase',
    pillar: '4. Data Principal Rights',
    title: 'Right to Erasure & Purpose Fulfillment Deletion',
    requirement: 'Personal data is erased upon consent withdrawal or as soon as the specified purpose is no longer being served, unless retention is mandated by law.',
    statutoryRef: 'Section 12(3) & 8(7)',
    riskIfMissing: 'High'
  },
  {
    id: 'p5_grievance',
    pillar: '5. Grievance Redressal',
    title: 'Redressal Officer & Statutory SLA',
    requirement: 'An effective grievance redressal mechanism is in place and the business contact information of the DPO or a person able to answer queries is published (s.8(9)). Rule 14 requires grievances to be responded to within a period not exceeding 90 days. Data Principals must exhaust this before approaching the Board (s.13(3)).',
    statutoryRef: 'Section 13',
    riskIfMissing: 'Medium'
  },
  {
    id: 'p6_dpo',
    pillar: '6. Significant Data Fiduciary (SDF)',
    title: 'India-Resident Data Protection Officer (DPO)',
    requirement: 'SDF entities appoint a Data Protection Officer based in India who reports directly to the Board of Directors.',
    statutoryRef: 'Section 10(2)(a)',
    riskIfMissing: 'Critical'
  },
  {
    id: 'p6_dpia',
    pillar: '6. Significant Data Fiduciary (SDF)',
    title: 'Data Protection Impact Assessment (DPIA) & Audit',
    requirement: 'SDF entities appoint an independent data auditor (s.10(2)(b)) and undertake periodic Data Protection Impact Assessments and periodic audits (s.10(2)(c)); Rule 13 requires these once every twelve months.',
    statutoryRef: 'Section 10(2)(b)-(c)',
    riskIfMissing: 'High'
  },
  {
    id: 'p7_security',
    pillar: '7. Technical Safeguards & Breaches',
    title: 'Reasonable Security Safeguards',
    requirement: 'Reasonable security safeguards, including the minimum measures in Rule 6 (encryption / obfuscation / masking or virtual tokens, access control, logs and monitoring, backups, retention of logs for one year), are implemented to prevent personal data breaches.',
    statutoryRef: 'Section 8(5)',
    riskIfMissing: 'Critical'
  },
  {
    id: 'p7_breach',
    pillar: '7. Technical Safeguards & Breaches',
    title: 'Breach Intimation to Board & Data Principals',
    requirement: 'Every personal data breach is intimated to the Data Protection Board and each affected Data Principal (no severity threshold). Rule 7: without delay, plus a detailed report to the Board within 72 hours of becoming aware.',
    statutoryRef: 'Section 8(6)',
    riskIfMissing: 'Critical'
  },
  {
    id: 'p8_crossborder',
    pillar: '8. Cross-Border Transfers',
    title: 'Cross-Border Transfer Restrictions (Section 16)',
    requirement: 'Personal data is not transferred to any country or territory restricted by Central Government notification under s.16(1), and any stricter sectoral localisation law (e.g. RBI payment data storage) is respected (s.16(2)).',
    statutoryRef: 'Section 16',
    riskIfMissing: 'Medium'
  }
];

export default function DPDPComplianceChecklist() {
  const [activeTab, setActiveTab] = useState<'checklist' | 'sdf' | 'penalty' | 'notice'>('checklist');

  // Checklist State
  const [answers, setAnswers] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    DPDP_PILLARS.forEach((q) => {
      initial[q.id] = false;
    });
    return initial;
  });

  // SDF Calculator State
  const [userVolume, setUserVolume] = useState<number>(500000);
  const [processesSensitiveData, setProcessesSensitiveData] = useState<boolean>(true);
  const [processesChildrenData, setProcessesChildrenData] = useState<boolean>(false);
  const [crossBorderTransfers, setCrossBorderTransfers] = useState<boolean>(true);
  const [publicOrderImpact, setPublicOrderImpact] = useState<boolean>(false);

  // Penalty Simulator State
  const [breachSeverity, setBreachSeverity] = useState<'minor' | 'moderate' | 'catastrophic'>('moderate');
  const [affectedCount, setAffectedCount] = useState<number>(50000);
  const [notifiedPromptly, setNotifiedPromptly] = useState<boolean>(true);
  const [securitySafeguardsFailed, setSecuritySafeguardsFailed] = useState<boolean>(false);

  // Consent Notice Generator State
  const [entityName, setEntityName] = useState<string>('Acme Innovations India Pvt. Ltd.');
  const [purpose, setPurpose] = useState<string>('Processing user orders, delivering logistics notifications, and credit verification');
  const [dataFields, setDataFields] = useState<string>('Full Name, Mobile Number, Delivery Address, PAN Card (for invoicing)');
  const [dpoEmail, setDpoEmail] = useState<string>('dpo@acme.example.in');
  const [grievanceUrl, setGrievanceUrl] = useState<string>('https://acme.example.in/privacy/grievance');
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // Toggle checklist
  const toggleAnswer = (id: string) => {
    setAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Score Calculation
  const auditScore = useMemo(() => {
    const total = DPDP_PILLARS.length;
    const completed = Object.values(answers).filter(Boolean).length;
    const percentage = Math.round((completed / total) * 100);

    let status = 'Significant gaps';
    let statusColor = 'text-red-600 dark:text-red-400';
    let badgeBg = 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800';

    if (percentage >= 85) {
      status = 'Strong self-assessed alignment';
      statusColor = 'text-emerald-600 dark:text-emerald-400';
      badgeBg = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
    } else if (percentage >= 50) {
      status = 'Moderate Alignment';
      statusColor = 'text-amber-600 dark:text-amber-400';
      badgeBg = 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
    }

    return { total, completed, percentage, status, statusColor, badgeBg };
  }, [answers]);

  // SDF indicator: only the Central Government can notify an SDF (s.10(1)).
  const sdfEvaluation = useMemo(() => {
    const factors: string[] = [];
    if (userVolume >= 1000000) factors.push('Large volume of personal data processed (s.10(1)(a))');
    if (processesSensitiveData) factors.push('Sensitive personal data processed (s.10(1)(a))');
    if (processesChildrenData) factors.push("Children's data processed - higher risk to Data Principal rights (s.10(1)(b))");
    if (publicOrderImpact) factors.push('Potential impact on sovereignty, electoral democracy, security of the State or public order (s.10(1)(c)-(f))');
    if (crossBorderTransfers) factors.push('Cross-border processing (not itself a s.10(1) factor, but relevant to risk)');

    const statutoryFactorCount = factors.filter((f) => !f.startsWith('Cross-border')).length;
    const isSdfLikely = statutoryFactorCount >= 2;

    return {
      factors,
      isSdfLikely,
      status: isSdfLikely ? 'Factors suggesting possible SDF notification' : 'Few s.10(1) factors indicated',
      requirements: [
        'If notified as an SDF: appoint a Data Protection Officer based in India, responsible to the Board of Directors (s.10(2)(a))',
        'If notified: appoint an independent data auditor (s.10(2)(b))',
        'If notified: periodic DPIA and periodic audit (s.10(2)(c)); Rule 13 - once every twelve months, report significant observations to the Board',
        'If notified: Rule 13 due diligence that algorithmic software is not likely to pose a risk to Data Principal rights; data localisation for personal data specified by the Central Government',
        'All Data Fiduciaries: general obligations under s.8, notice (s.5), consent (s.6), grievance redressal (s.8(10), s.13)'
      ]
    };
  }, [userVolume, processesSensitiveData, processesChildrenData, crossBorderTransfers, publicOrderImpact]);

  // Schedule items engaged (statutory maximums only; the Board fixes any amount under s.33(2))
  const penaltyEstimation = useMemo(() => {
    const engaged = DPDP_PENALTY_SCHEDULE.filter(
      (item) => (item.item === 1 && securitySafeguardsFailed) || (item.item === 2 && !notifiedPromptly)
    );
    return { engaged };
  }, [notifiedPromptly, securitySafeguardsFailed]);

  // Notice Text
  const generatedNoticeText = useMemo(() => {
    return `DRAFT NOTICE UNDER SECTION 5 OF THE DIGITAL PERSONAL DATA PROTECTION ACT, 2023 (read with Rule 3, DPDP Rules, 2025)

1. DATA FIDUCIARY IDENTITY:
This notice is issued by ${entityName} ("Data Fiduciary").

2. SPECIFIC PERSONAL DATA COLLECTED:
In connection with your use of our services, we seek your explicit consent to process the following categories of digital personal data:
- ${dataFields}

3. ITEMISED PURPOSE OF PROCESSING:
The personal data collected will be processed strictly for the following purposes:
- ${purpose}

4. RIGHTS OF THE DATA PRINCIPAL:
Under the provisions of the DPDP Act, 2023, you are entitled to:
a) Right to access a summary of personal data being processed (Section 11).
b) Right to correction, completion, and updating of inaccurate data (Section 12).
c) Right to erasure of personal data once the specified purpose is fulfilled (Section 12).
d) Right to withdraw consent at any time, with ease comparable to giving it (Section 6(4)).
e) Right to grievance redressal (Section 13) and to nominate another individual (Section 14).

5. GRIEVANCE REDRESSAL & DATA PROTECTION OFFICER (DPO):
If you have any questions, concerns, or grievances regarding the processing of your data, you may contact our designated officer:
- Email: ${dpoEmail}
- Online Grievance Portal: ${grievanceUrl}

After exhausting our grievance redressal mechanism, you may make a complaint to the Data Protection Board of India (Section 13(3)) in the manner specified by the Board.

This notice is available in English and in the languages specified in the Eighth Schedule to the Constitution (Section 5(3)).`;
  }, [entityName, dataFields, purpose, dpoEmail, grievanceUrl]);

  const handleCopyNotice = () => {
    void navigator.clipboard.writeText(generatedNoticeText);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      <ComplianceDisclaimer sources="the Digital Personal Data Protection Act, 2023 and the DPDP Rules, 2025 (notified 13 Nov 2025; most obligations commence 18 months later)" />
      {/* Statutory Banner */}
      <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-teal-500/10 border border-blue-500/20 dark:border-blue-500/30 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>DPDP Act 2023 (Act No. 22 of 2023) Framework</span>
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              8 Statutory Pillars &bull; Section 10 SDF Evaluator
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${auditScore.badgeBg}`}>
              {auditScore.percentage}% self-assessed • {auditScore.status}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('checklist')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'checklist'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          8-Pillar Compliance Audit
        </button>
        <button
          onClick={() => setActiveTab('sdf')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'sdf'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Building className="w-4 h-4" />
          SDF Factors (Section 10)
        </button>
        <button
          onClick={() => setActiveTab('penalty')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'penalty'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Scale className="w-4 h-4" />
          Section 33 Penalty Ceilings
        </button>
        <button
          onClick={() => setActiveTab('notice')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'notice'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Section 5 Consent Notice Studio
        </button>
      </div>

      {/* TAB 1: 8-PILLAR STATUTORY AUDIT */}
      {activeTab === 'checklist' && (
        <div className="space-y-6">
          {/* Audit Score Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Statutory Alignment Scorecard
              </span>
              <div className="text-3xl font-black text-slate-900 dark:text-white">
                {auditScore.completed} of {auditScore.total} items self-reported as implemented
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Indicative self-assessment against selected obligations of the DPDP Act, 2023 and DPDP Rules, 2025. Not an audit or certification.
              </p>
            </div>

            <div className="w-full md:w-64 space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>Readiness Progress</span>
                <span>{auditScore.percentage}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
                <div
                  className={`h-full transition-all duration-500 ${
                    auditScore.percentage >= 85
                      ? 'bg-emerald-500'
                      : auditScore.percentage >= 50
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${auditScore.percentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Checklist Items */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DPDP_PILLARS.map((item) => {
              const isChecked = !!answers[item.id];
              return (
                <div
                  key={item.id}
                  onClick={() => toggleAnswer(item.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isChecked
                      ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-300 dark:border-blue-800 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {isChecked ? (
                          <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-500">{item.pillar}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {item.statutoryRef}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {item.requirement}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                        item.riskIfMissing === 'Critical'
                          ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                          : item.riskIfMissing === 'High'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {item.riskIfMissing}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SDF CLASSIFIER */}
      {activeTab === 'sdf' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building className="w-5 h-5 text-blue-600" />
              SDF Factor Check (Section 10)
            </h3>
            <p className="text-xs text-slate-500">
              Only the Central Government can notify a Data Fiduciary as a Significant Data Fiduciary (s.10(1)), on an assessment of factors such as volume and sensitivity of data, risk to Data Principal rights, and impact on sovereignty, electoral democracy, security of the State and public order. The Act sets no numeric threshold; the volume slider below is an illustrative indicator only.
            </p>

            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Volume of Active Indian Data Principals: {userVolume.toLocaleString('en-IN')}
                </label>
                <input
                  type="range"
                  min="10000"
                  max="10000000"
                  step="50000"
                  value={userVolume}
                  onChange={(e) => setUserVolume(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input
                    type="checkbox"
                    checked={processesSensitiveData}
                    onChange={(e) => setProcessesSensitiveData(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Processes High-Sensitivity Data</div>
                    <div className="text-slate-500">Financial records, health metrics, biometrics, or Aadhaar tokens</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input
                    type="checkbox"
                    checked={processesChildrenData}
                    onChange={(e) => setProcessesChildrenData(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Processes Data of Children (Minors under 18)</div>
                    <div className="text-slate-500">Subject to Section 9 parental consent and zero-tracking mandates</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input
                    type="checkbox"
                    checked={crossBorderTransfers}
                    onChange={(e) => setCrossBorderTransfers(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Cross-Border Cloud Processing</div>
                    <div className="text-slate-500">Data transfers to foreign cloud regions or international SaaS vendors</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input
                    type="checkbox"
                    checked={publicOrderImpact}
                    onChange={(e) => setPublicOrderImpact(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Systemic Public Order / Electoral Influence</div>
                    <div className="text-slate-500">Social media, public opinion, critical national infrastructure</div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Classification Assessment
              </span>
              <div className={`p-4 rounded-xl border ${
                sdfEvaluation.isSdfLikely
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              }`}>
                <div className="text-base font-bold">{sdfEvaluation.status}</div>
                <div className="text-xs mt-1">Not a classification. Only a Central Government notification makes an entity an SDF.</div>
              </div>
              {sdfEvaluation.factors.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc list-inside">
                  {sdfEvaluation.factors.map((f) => <li key={f}>{f}</li>)}
                </ul>
              )}

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  Obligations to plan for:
                </div>
                <ul className="space-y-2">
                  {sdfEvaluation.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="text-blue-500 font-bold">•</span>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              Reference: Section 10 of Digital Personal Data Protection Act, 2023.
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STATUTORY PENALTY SIMULATOR */}
      {activeTab === 'penalty' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Facts relevant to Schedule items
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Estimated Number of Affected Data Principals
                </label>
                <input
                  type="number"
                  min="1"
                  value={affectedCount}
                  onChange={(e) => setAffectedCount(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Severity & Nature of Data Exposed
                </label>
                <select
                  value={breachSeverity}
                  onChange={(e) => setBreachSeverity(e.target.value as 'minor' | 'moderate' | 'catastrophic')}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="minor">Minor (Name, Email, Phone without credentials)</option>
                  <option value="moderate">Moderate (Customer order history, transaction records, addresses)</option>
                  <option value="catastrophic">Catastrophic (Passwords, Banking/KYC tokens, Aadhaar, Health)</option>
                </select>
              </div>

              <div className="space-y-2 pt-2">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={securitySafeguardsFailed}
                    onChange={(e) => setSecuritySafeguardsFailed(e.target.checked)}
                    className="w-4 h-4 rounded text-red-600"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Failure in Reasonable Security Safeguards</div>
                    <div className="text-slate-500">Unencrypted DB, weak passwords, unpatched server (Schedule Item 1)</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!notifiedPromptly}
                    onChange={(e) => setNotifiedPromptly(!e.target.checked)}
                    className="w-4 h-4 rounded text-red-600"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Delay or Failure in Notifying Board / Principals</div>
                    <div className="text-slate-500">Violates Section 8(6) mandatory breach reporting (Schedule Item 2)</div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Statutory Financial Liability
              </span>

              <div className="p-5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 space-y-2">
                <div className="text-xs font-bold text-red-700 dark:text-red-400 uppercase">
                  Schedule items potentially engaged (statutory maximums)
                </div>
                {penaltyEstimation.engaged.length === 0 ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400">None flagged from the facts selected.</p>
                ) : (
                  <ul className="space-y-1 text-sm text-red-700 dark:text-red-300">
                    {penaltyEstimation.engaged.map((i) => (
                      <li key={i.item}>Item {i.item} ({i.provision}): up to <strong>{i.maxLabel}</strong></li>
                    ))}
                  </ul>
                )}
                <div className="text-xs text-slate-500">
                  These are maximums per Schedule item, not a prediction. Affected count ({affectedCount.toLocaleString('en-IN')}) and data sensitivity ({breachSeverity}) are among the factors the Board weighs under s.33(2).
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed">
                <p>
                  <strong>Factors the Board must have regard to under s.33(2) include:</strong>
                </p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Nature, gravity and duration of the breach; type and nature of personal data affected.</li>
                  <li>Repetitive nature; gain or loss realised or avoided.</li>
                  <li>Action taken to mitigate effects, its timeliness and effectiveness.</li>
                  <li>Whether the penalty is proportionate and effective, and its likely impact on the person.</li>
                </ul>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              Penalties are imposed by the Data Protection Board after an inquiry (s.28, s.33). Item 7 (residual): up to ₹50 crore.
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONSENT NOTICE GENERATOR */}
      {activeTab === 'notice' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Section 5 Notice Parameters
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Legal Entity / Data Fiduciary Name
                </label>
                <input
                  type="text"
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Categories of Personal Data Requested
                </label>
                <input
                  type="text"
                  value={dataFields}
                  onChange={(e) => setDataFields(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Specified & Itemized Processing Purposes
                </label>
                <textarea
                  rows={2}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    DPO / Grievance Officer Email
                  </label>
                  <input
                    type="email"
                    value={dpoEmail}
                    onChange={(e) => setDpoEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Online Grievance URL
                  </label>
                  <input
                    type="text"
                    value={grievanceUrl}
                    onChange={(e) => setGrievanceUrl(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Draft (English)
                </span>
                <button
                  onClick={handleCopyNotice}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                  {copiedNotice ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedNotice ? 'Copied' : 'Copy Notice'}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-y-auto max-h-[360px] border border-slate-800 leading-relaxed whitespace-pre-wrap">
                {generatedNoticeText}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span>Section 5 Notice Format</span>
              <span className="text-amber-600 dark:text-amber-400 font-semibold">Draft - review against s.5 and Rule 3</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
