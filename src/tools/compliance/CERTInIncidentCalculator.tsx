import { useState, useMemo, useEffect } from 'react';
import ComplianceDisclaimer from '../../components/compliance/ComplianceDisclaimer';
import { addDays, formatISODate, parseISODate, todayInTimeZone } from '../../utils/dates';
import {
  Clock,
  AlertTriangle,
  ShieldAlert,
  FileCheck,
  Copy,
  Check,
  Calendar,
  Terminal,
  FileText,
  HardDrive,
  Info,
  UploadCloud,
  AlertCircle
} from 'lucide-react';

/* =========================================================================
   ANNEXURE I, CERT-In DIRECTIONS No. 20(3)/2022-CERT-In DATED 28 APRIL 2022
   (verbatim list). Every listed type must be reported within 6 hours of
   noticing it; there are no severity tiers that change the deadline.
   ========================================================================= */

interface IncidentType {
  id: number;
  roman: string;
  name: string;
}

const CERT_IN_INCIDENTS: IncidentType[] = [
  { id: 1, roman: 'i', name: 'Targeted scanning/probing of critical networks/systems' },
  { id: 2, roman: 'ii', name: 'Compromise of critical systems/information' },
  { id: 3, roman: 'iii', name: 'Unauthorised access of IT systems/data' },
  { id: 4, roman: 'iv', name: 'Defacement of website or intrusion into a website and unauthorised changes such as inserting malicious code, links to external websites etc.' },
  { id: 5, roman: 'v', name: 'Malicious code attacks such as spreading of virus/worm/Trojan/Bots/Spyware/Ransomware/Cryptominers' },
  { id: 6, roman: 'vi', name: 'Attack on servers such as Database, Mail and DNS and network devices such as Routers' },
  { id: 7, roman: 'vii', name: 'Identity Theft, spoofing and phishing attacks' },
  { id: 8, roman: 'viii', name: 'Denial of Service (DoS) and Distributed Denial of Service (DDoS) attacks' },
  { id: 9, roman: 'ix', name: 'Attacks on Critical infrastructure, SCADA and operational technology systems and Wireless networks' },
  { id: 10, roman: 'x', name: 'Attacks on Application such as E-Governance, E-Commerce etc.' },
  { id: 11, roman: 'xi', name: 'Data Breach' },
  { id: 12, roman: 'xii', name: 'Data Leak' },
  { id: 13, roman: 'xiii', name: 'Attacks on Internet of Things (IoT) devices and associated systems, networks, software, servers' },
  { id: 14, roman: 'xiv', name: 'Attacks or incident affecting Digital Payment systems' },
  { id: 15, roman: 'xv', name: 'Attacks through Malicious mobile Apps' },
  { id: 16, roman: 'xvi', name: 'Fake mobile Apps' },
  { id: 17, roman: 'xvii', name: 'Unauthorised access to social media accounts' },
  { id: 18, roman: 'xviii', name: 'Attacks or malicious/suspicious activities affecting Cloud computing systems/servers/software/applications' },
  { id: 19, roman: 'xix', name: 'Attacks or malicious/suspicious activities affecting systems/servers/networks/software/applications related to Big Data, Block chain, virtual assets, virtual asset exchanges, custodian wallets, Robotics, 3D and 4D Printing, additive manufacturing, Drones' },
  { id: 20, roman: 'xx', name: 'Attacks or malicious/suspicious activities affecting systems/servers/software/applications related to Artificial Intelligence and Machine Learning' }
];

/** SHA-256 of zero bytes: shown when an empty file is hashed. */
const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

export default function CERTInIncidentCalculator() {
  const [activeTab, setActiveTab] = useState<'incident' | 'retention' | 'evidence'>('incident');

  // ===================== TAB 1: 6-HOUR CLOCK & REPORTING =====================
  const [detectionTime, setDetectionTime] = useState<string>(() => {
    const now = new Date();
    // format as YYYY-MM-DDTHH:mm
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${mins}`;
  });

  const [selectedIncidentId, setSelectedIncidentId] = useState<number>(5);
  const [orgName, setOrgName] = useState<string>('Acme Technologies Pvt Ltd');
  const [affectedSystems, setAffectedSystems] = useState<string>('Production AWS Elastic Kubernetes Service & Primary PostgreSQL Cluster');
  const [pocName, setPocName] = useState<string>('Rajesh Sharma, Chief Information Security Officer (CISO)');
  const [pocContact, setPocContact] = useState<string>('+91 98765 43210 / ciso@acme.example.in');
  const [remediationSteps, setRemediationSteps] = useState<string>('Isolated affected subnets, revoked compromised IAM credentials, initiated forensics dump.');
  const [copiedDraft, setCopiedDraft] = useState<boolean>(false);

  // Time calculations
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const incidentCalculation = useMemo(() => {
    const detected = new Date(detectionTime);
    if (isNaN(detected.getTime())) {
      return {
        isValid: false,
        detected: new Date(),
        deadline: new Date(),
        remainingMs: 0,
        elapsedMs: 0,
        isExpired: false,
        remainingHours: 0,
        remainingMins: 0,
        remainingSecs: 0,
        percentUsed: 0
      };
    }
    const deadline = new Date(detected.getTime() + 6 * 60 * 60 * 1000); // 6 hours
    const remainingMs = deadline.getTime() - currentTime.getTime();
    const elapsedMs = currentTime.getTime() - detected.getTime();
    const isExpired = remainingMs <= 0;

    const remainingHours = Math.max(0, Math.floor(remainingMs / (1000 * 60 * 60)));
    const remainingMins = Math.max(0, Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60)));
    const remainingSecs = Math.max(0, Math.floor((remainingMs % (1000 * 60)) / 1000));

    return {
      isValid: true,
      detected,
      deadline,
      remainingMs,
      elapsedMs,
      isExpired,
      remainingHours,
      remainingMins,
      remainingSecs,
      percentUsed: Math.min(100, Math.max(0, (elapsedMs / (6 * 3600 * 1000)) * 100))
    };
  }, [detectionTime, currentTime]);

  const selectedIncident = useMemo(() => {
    return CERT_IN_INCIDENTS.find(i => i.id === selectedIncidentId) || CERT_IN_INCIDENTS[0];
  }, [selectedIncidentId]);

  const incidentReportText = useMemo(() => {
    const detectedStr = incidentCalculation.isValid ? incidentCalculation.detected.toUTCString() + ' (' + incidentCalculation.detected.toLocaleString('en-IN') + ' local time)' : '';
    const deadlineStr = incidentCalculation.isValid ? incidentCalculation.deadline.toUTCString() + ' (' + incidentCalculation.deadline.toLocaleString('en-IN') + ' local time)' : '';

    return `To: incident@cert-in.org.in
Subject: Cyber security incident report - ${orgName} - Annexure I (${selectedIncident.roman})

DRAFT INCIDENT REPORT - DIRECTIONS No. 20(3)/2022-CERT-In DATED 28 APRIL 2022
(issued under section 70B(6) of the Information Technology Act, 2000)
Use the incident reporting form / format published on www.cert-in.org.in.

1. REPORTING ENTITY DETAILS:
   - Organization: ${orgName}
   - Designated Security POC: ${pocName}
   - Contact / 24x7 Hotline: ${pocContact}

2. INCIDENT CLASSIFICATION:
   - Annexure I item (${selectedIncident.roman}): ${selectedIncident.name}

3. TIMELINE & STATUTORY DEADLINE:
   - Incident Noticed At: ${detectedStr}
   - 6-Hour Reporting Deadline (direction (ii)): ${deadlineStr}
   - Time Elapsed: ${incidentCalculation.isValid ? Math.floor(incidentCalculation.elapsedMs / 60000) : 0} minutes

4. AFFECTED INFRASTRUCTURE & ASSETS:
   - Systems Impacted: ${affectedSystems}

5. MITIGATION / IMMEDIATE CONTAINMENT ACTIONS:
   - ${remediationSteps}

6. LOGS & TIME SYNCHRONISATION:
   - Logs of all ICT systems are maintained for a rolling 180 days within India (direction (iv)): [confirm]
   - ICT system clocks are synchronised to NIC / NPL NTP servers or sources traceable to them (direction (i)): [confirm]

Reported by:
${pocName}
${orgName}`;
  }, [orgName, pocName, pocContact, selectedIncident, incidentCalculation, affectedSystems, remediationSteps]);

  // ===================== TAB 2: 180-DAY LOG RETENTION =====================
  const [logStartDate, setLogStartDate] = useState<string>(() => formatISODate(addDays(todayInTimeZone(), -30)));
  const [dailyLogSizeGB, setDailyLogSizeGB] = useState<number>(25);
  const [ntpServerChoice, setNtpServerChoice] = useState<'npl' | 'nic'>('npl');

  const logRetentionCalc = useMemo(() => {
    const startDate = parseISODate(logStartDate);
    if (!startDate) return null;
    const start = logStartDate;
    const expiry = formatISODate(addDays(startDate, 180));
    const totalStorageGB = dailyLogSizeGB * 180;
    const totalStorageTB = (totalStorageGB / 1024).toFixed(2);
    const recommendedBudgetTB = (parseFloat(totalStorageTB) * 1.3).toFixed(2); // 30% overhead for indexes

    return {
      start,
      expiry,
      totalStorageGB,
      totalStorageTB,
      recommendedBudgetTB
    };
  }, [logStartDate, dailyLogSizeGB]);

  // ===================== TAB 3: BSA SECTION 63 CERTIFICATE =====================
  const [evidenceName, setEvidenceName] = useState<string>('audit_access_logs_20261014.tar.gz');
  const [evidenceHash, setEvidenceHash] = useState<string>('');
  const [isHashing, setIsHashing] = useState<boolean>(false);
  const [deviceHostname, setDeviceHostname] = useState<string>('prod-app-cluster-01.internal');
  const [deviceIp, setDeviceIp] = useState<string>('10.14.0.128');
  const [certifierName, setCertifierName] = useState<string>('Sunil Kumar');
  const [certifierDesignation, setCertifierDesignation] = useState<string>('Head of Cloud Infrastructure & DevSecOps');
  const [certCopied, setCertCopied] = useState<boolean>(false);

  // Compute file hash client-side
  const handleFileHash = async (file: File) => {
    setIsHashing(true);
    setEvidenceName(file.name);
    if (file.size === 0) {
      alert('This file is empty (0 bytes). Its SHA-256 would be the empty-input hash, which identifies no evidence. Choose the actual evidence file.');
    }
    try {
      const arrayBuffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      setEvidenceHash(hashHex);
    } catch {
      alert('Unable to compute SHA-256 hash client-side.');
    } finally {
      setIsHashing(false);
    }
  };

  const certificateText = useMemo(() => {
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const hashLine = !evidenceHash.trim()
      ? '[SHA-256 not computed - hash the evidence file above]'
      : evidenceHash.trim().toLowerCase() === EMPTY_SHA256
      ? `${evidenceHash.trim()} [WARNING: this is the hash of an EMPTY input]`
      : evidenceHash.trim();
    return `DRAFT CERTIFICATE - SECTION 63(4), BHARATIYA SAKSHYA ADHINIYAM, 2023
(in force from 1 July 2024; replaced section 65B of the Indian Evidence Act, 1872)
Use the certificate form in the Schedule to the BSA: Part A is signed by the party / person in charge of the device, and Part B by an expert. This draft only collects Part A details.

PART A (to be filled by the party)
I, ${certifierName}, ${certifierDesignation} at ${orgName}, state as follows:

1. The electronic record described below was produced from the following computer / digital device, which was in my lawful control during the relevant period:
   - Device hostname / identifier: ${deviceHostname}
   - Network address: ${deviceIp}
   - Make / model / serial number: [fill in]

2. The device was used regularly to create, store or process information for the activities of ${orgName}, and information of this kind was regularly fed into it in the ordinary course of those activities.

3. Throughout the relevant period the device was operating properly or, if not, any malfunction did not affect the electronic record or its accuracy: [state any exceptions].

4. Details of the electronic record:
   - File / record name: ${evidenceName}
   - Hash algorithm: SHA-256
   - Hash value: ${hashLine}

Place: [place]          Date: ${today}

_______________________________
Signature: ${certifierName}

PART B (to be filled by the expert): [to be completed separately by the expert]`;
  }, [certifierName, certifierDesignation, orgName, deviceHostname, deviceIp, evidenceName, evidenceHash]);

  const copyToClipboard = (text: string, setCopied: (v: boolean) => void) => {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <ComplianceDisclaimer sources="CERT-In Directions No. 20(3)/2022-CERT-In dated 28 April 2022 under s.70B(6) IT Act, 2000 and s.63 of the Bharatiya Sakshya Adhiniyam, 2023" />
      {/* Statutory Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-gradient-to-r from-red-500/10 via-amber-500/10 to-blue-500/10 border border-red-500/20 dark:border-red-500/30 rounded-2xl shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>CERT-In 6-Hour Reporting &amp; BSA Sec 63</span>
          </span>
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            180-Day Logs &bull; NIC / NPL Clock Sync
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono">
            IST: {currentTime.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })}
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('incident')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'incident'
              ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          CERT-In 6-Hour Clock & Reporting
        </button>
        <button
          onClick={() => setActiveTab('retention')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'retention'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <HardDrive className="w-4 h-4" />
          180-Day Log Retention & NTP Sync
        </button>
        <button
          onClick={() => setActiveTab('evidence')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'evidence'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          BSA Sec 63 Evidence Certificate
        </button>
      </div>

      {/* TAB 1: 6-HOUR CLOCK & REPORTING */}
      {activeTab === 'incident' && (
        <div className="space-y-6">
          {/* Countdown & Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Status 1: Remaining Time */}
            <div className={`p-5 rounded-2xl border ${
              incidentCalculation.isExpired
                ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800'
                : incidentCalculation.remainingHours < 2
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Reporting Window
                </span>
                <Clock className={`w-5 h-5 ${
                  incidentCalculation.isExpired ? 'text-red-600' : incidentCalculation.remainingHours < 2 ? 'text-amber-600' : 'text-emerald-600'
                }`} />
              </div>
              <div className="mt-3">
                {incidentCalculation.isExpired ? (
                  <div className="text-2xl font-black text-red-600 dark:text-red-400">
                    STATUTORY DEADLINE EXPIRED
                  </div>
                ) : (
                  <div className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
                    {String(incidentCalculation.remainingHours).padStart(2, '0')}:
                    {String(incidentCalculation.remainingMins).padStart(2, '0')}:
                    {String(incidentCalculation.remainingSecs).padStart(2, '0')}
                  </div>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {incidentCalculation.isExpired
                    ? 'Report immediately to CERT-In to mitigate non-compliance liability under IT Act § 70B(7).'
                    : 'Time remaining to submit initial cyber incident report.'}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full mt-4 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    incidentCalculation.isExpired
                      ? 'bg-red-600'
                      : incidentCalculation.remainingHours < 2
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${incidentCalculation.percentUsed}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>Detected: 0h</span>
                <span>Deadline: 6h (Mandatory)</span>
              </div>
            </div>

            {/* Status 2: Detection & Deadline Times */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Timestamps (your local time)
              </span>
              <div className="space-y-3 mt-3">
                <div>
                  <div className="text-xs text-slate-500">Detection Timestamp:</div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 font-mono">
                    {incidentCalculation.isValid ? incidentCalculation.detected.toLocaleString('en-IN') : 'Invalid'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">CERT-In Cutoff Time:</div>
                  <div className="text-sm font-bold text-red-600 dark:text-red-400 font-mono">
                    {incidentCalculation.isValid ? incidentCalculation.deadline.toLocaleString('en-IN') : 'Invalid'}
                  </div>
                </div>
              </div>
            </div>

            {/* Status 3: Statutory Penalty Notice */}
            <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4" />
                  Section 70B(7) IT Act
                </div>
                <div className="text-sm text-slate-300 mt-2">
                  Failure to provide information called for or to comply with directions under s.70B(6) is punishable with imprisonment up to <strong>1 year</strong>, or fine up to <strong>₹1,00,000</strong>, or both (verify with the current text).
                </div>
              </div>
              <div className="text-xs text-slate-400 mt-3 pt-3 border-t border-slate-800 flex items-center justify-between">
                <span>CERT-In Desk: 1800-11-4949</span>
                <span className="text-amber-400 font-mono">incident@cert-in.org.in</span>
              </div>
            </div>
          </div>

          {/* Form & Incident Selection */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form Inputs */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                Incident Parameters & Entity Context
              </h3>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Incident Detection Timestamp (Notice / Awareness)
                </label>
                <input
                  type="datetime-local"
                  value={detectionTime}
                  onChange={(e) => setDetectionTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Incident Type (CERT-In Annexure I - all reportable within 6 hours)
                </label>
                <select
                  value={selectedIncidentId}
                  onChange={(e) => setSelectedIncidentId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none"
                >
                  {CERT_IN_INCIDENTS.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      ({inc.roman}) {inc.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 italic">
                  Annexure I, item ({selectedIncident.roman}) of CERT-In Directions No. 20(3)/2022-CERT-In: report within 6 hours of noticing it or being told about it.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Security Officer (POC) & Role
                  </label>
                  <input
                    type="text"
                    value={pocName}
                    onChange={(e) => setPocName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  24x7 Contact Hotline / Official Email
                </label>
                <input
                  type="text"
                  value={pocContact}
                  onChange={(e) => setPocContact(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Impacted Systems & Infrastructure
                </label>
                <input
                  type="text"
                  value={affectedSystems}
                  onChange={(e) => setAffectedSystems(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Immediate Remediation & Containment Actions
                </label>
                <textarea
                  rows={2}
                  value={remediationSteps}
                  onChange={(e) => setRemediationSteps(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Generated Notification Draft */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    CERT-In Report Draft
                  </h3>
                  <button
                    onClick={() => copyToClipboard(incidentReportText, setCopiedDraft)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
                  >
                    {copiedDraft ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedDraft ? 'Copied to Clipboard' : 'Copy Report'}
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto max-h-[380px] border border-slate-800 leading-relaxed whitespace-pre-wrap">
                  {incidentReportText}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>Email directly: <strong>incident@cert-in.org.in</strong></span>
                <a
                  href={`mailto:incident@cert-in.org.in?subject=${encodeURIComponent(`[STATUTORY INCIDENT REPORT] ${orgName} - ${selectedIncident.name}`)}&body=${encodeURIComponent(incidentReportText)}`}
                  className="text-red-600 dark:text-red-400 hover:underline font-semibold"
                >
                  Open in Mail Client →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 180-DAY LOG RETENTION & NTP SYNC */}
      {activeTab === 'retention' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                Retention Parameters
              </h3>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Log Ingestion Start Date
                </label>
                <input
                  type="date"
                  value={logStartDate}
                  onChange={(e) => setLogStartDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Daily ICT Log Volume (GB/Day across all nodes)
                </label>
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={dailyLogSizeGB}
                  onChange={(e) => setDailyLogSizeGB(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
                <p className="text-xs text-slate-500 mt-1">Includes firewalls, load balancers, VPC flow logs, audit trails, and OS logs.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  NTP Source (NIC or NPL, direction (i))
                </label>
                <select
                  value={ntpServerChoice}
                  onChange={(e) => setNtpServerChoice(e.target.value as typeof ntpServerChoice)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="npl">National Physical Laboratory (time.nplindia.org)</option>
                  <option value="nic">National Informatics Centre (samay.nic.in)</option>
                </select>
              </div>
            </div>

            {/* Statutory Calculation Summary */}
            <div className="md:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-blue-600" />
                180-Day Rolling Log Retention (direction (iv))
              </h3>

              {logRetentionCalc && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Mandatory Retention</span>
                    <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">180 Days</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      Until: <strong>{logRetentionCalc.expiry}</strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Total Raw Logs Storage</span>
                    <div className="text-2xl font-black text-slate-800 dark:text-slate-200 mt-1">
                      {logRetentionCalc.totalStorageTB} TB
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {logRetentionCalc.totalStorageGB.toLocaleString('en-IN')} GB raw capacity
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Recommended Tier-2 Cold S3</span>
                    <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                      {logRetentionCalc.recommendedBudgetTB} TB
                    </div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                      Includes 30% index & compression buffer
                    </div>
                  </div>
                </div>
              )}

              {/* NTP Server Configuration Snippets */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-slate-500" />
                    Mandatory Indian NTP Sync Configuration (Chrony / NTPD)
                  </span>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    Example only - adapt to your environment
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 text-slate-200 font-mono text-xs overflow-x-auto border border-slate-800">
                  <div className="text-slate-500"># /etc/chrony/chrony.conf or /etc/ntp.conf</div>
                  <div className="text-amber-400 mt-1">
                    {ntpServerChoice === 'npl'
                      ? 'server time.nplindia.org iburst prefer'
                      : 'server samay1.nic.in iburst prefer'}
                  </div>
                  <div className="text-slate-400">{ntpServerChoice === 'npl' ? 'server samay1.nic.in iburst' : 'server time.nplindia.org iburst'}</div>
                  <div className="text-slate-500"># Do not add sources that are not traceable to NIC / NPL</div>
                  <div className="text-slate-500 mt-2"># Enable rolling local drift compensation</div>
                  <div className="text-slate-400">driftfile /var/lib/chrony/drift</div>
                  <div className="text-slate-400">makestep 1.0 3</div>
                  <div className="text-slate-400">rtcsync</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BSA SECTION 63 EVIDENCE CERTIFICATE */}
      {activeTab === 'evidence' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form & Hash Calculator */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-emerald-600" />
                Electronic Evidence & Custodian Details
              </h3>

              {/* Upload to Hash */}
              <div className="p-4 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 text-center">
                <UploadCloud className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
                <label className="cursor-pointer text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline">
                  <span>{isHashing ? 'Hashing file...' : 'Compute SHA-256 Checksum from Local File'}</span>
                  <input
                    type="file"
                    className="hidden"
                    disabled={isHashing}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileHash(e.target.files[0]);
                      }
                    }}
                  />
                </label>
                <p className="text-[11px] text-slate-500 mt-1">Processed 100% locally in your browser via Web Crypto API. No files uploaded.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Evidence Artifact / Archive Name
                </label>
                <input
                  type="text"
                  value={evidenceName}
                  onChange={(e) => setEvidenceName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  SHA-256 Hash of the Evidence File
                </label>
                <input
                  type="text"
                  value={evidenceHash}
                  placeholder="Compute from the file above or paste a SHA-256 hash"
                  onChange={(e) => setEvidenceHash(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Device Hostname / Cluster
                  </label>
                  <input
                    type="text"
                    value={deviceHostname}
                    onChange={(e) => setDeviceHostname(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Internal IP Address
                  </label>
                  <input
                    type="text"
                    value={deviceIp}
                    onChange={(e) => setDeviceIp(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Certifying Custodian Name
                  </label>
                  <input
                    type="text"
                    value={certifierName}
                    onChange={(e) => setCertifierName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Official Designation / Role
                  </label>
                  <input
                    type="text"
                    value={certifierDesignation}
                    onChange={(e) => setCertifierDesignation(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Ready to Print / Copy Legal Certificate */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-emerald-600" />
                    Certificate Draft (Part A)
                  </h3>
                  <button
                    onClick={() => copyToClipboard(certificateText, setCertCopied)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                  >
                    {certCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {certCopied ? 'Copied' : 'Copy Certificate'}
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 font-serif text-xs text-slate-800 dark:text-slate-200 overflow-y-auto max-h-[400px] border border-slate-200 dark:border-slate-800 leading-relaxed whitespace-pre-wrap shadow-inner">
                  {certificateText}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>Admissibility is decided by the court</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">BSA s.63(4): Part B expert certificate also required</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statutory Guidance FAQ Footer */}
      <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Info className="w-4 h-4 text-blue-500" />
          Notes:
        </div>
        <ul className="list-disc list-inside space-y-1">
          <li><strong>CERT-In Directions (28 Apr 2022, effective 60 days later):</strong> apply to service providers, intermediaries, data centres, body corporate and Government organisations.</li>
          <li><strong>6-hour clock:</strong> runs from noticing the incident or it being brought to notice (direction (ii)); every Annexure I type has the same 6-hour deadline. CERT-In's FAQs allow initial reports with available details, followed by updates.</li>
          <li><strong>Logs &amp; clocks:</strong> logs of all ICT systems for a rolling 180 days within India (direction (iv)); clocks synchronised to NIC / NPL NTP or traceable sources (direction (i)).</li>
          <li><strong>Bharatiya Sakshya Adhiniyam, 2023:</strong> s.63 (in force 1 July 2024) replaced s.65B of the Indian Evidence Act, 1872; the s.63(4) certificate in the Schedule includes the hash of the electronic record and has Part A (party) and Part B (expert).</li>
        </ul>
      </div>
    </div>
  );
}
