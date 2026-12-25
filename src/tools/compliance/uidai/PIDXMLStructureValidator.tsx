import { useState, useMemo } from 'react';
import ComplianceDisclaimer from '../../../components/compliance/ComplianceDisclaimer';

const FINGER_POSITIONS = [
  'LEFT_THUMB', 'LEFT_INDEX', 'LEFT_MIDDLE', 'LEFT_RING', 'LEFT_LITTLE',
  'RIGHT_THUMB', 'RIGHT_INDEX', 'RIGHT_MIDDLE', 'RIGHT_RING', 'RIGHT_LITTLE',
];

/** Allowed "posh" values per biometric type (Auth API 2.5 PID 2.0). */
const POSH_BY_TYPE: Record<string, string[]> = {
  FMR: [...FINGER_POSITIONS, 'UNKNOWN'],
  FIR: [...FINGER_POSITIONS, 'UNKNOWN'],
  IIR: ['LEFT_IRIS', 'RIGHT_IRIS', 'UNKNOWN'],
  FID: ['FACE', 'UNKNOWN'],
};
import {
  FileCode,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  Copy,
  Check,
  Fingerprint
} from 'lucide-react';

const SAMPLE_PID_XML = `<?xml version="1.0" encoding="UTF-8"?>
<Pid ts="2024-10-14T12:30:45" ver="2.0">
  <Demo lang="01">
    <Pi ms="E" mv="100" name="Rahul Suresh Sharma" gender="M" dob="1992-08-15" dobt="V"/>
    <Pa co="S/O Suresh Sharma" house="402" street="1st Main" pc="560103" dist="Bengaluru" state="Karnataka"/>
  </Demo>
  <Bios dih="sample_device_info_hash">
    <Bio type="FMR" posh="LEFT_INDEX" bs="sample_base64_device_signature">
      Rk1SACAyMAAAAADwAPwAgAAAAEAAAAAAACQAJAAg...sample_base64_iso_minutiae...
    </Bio>
  </Bios>
</Pid>`;

export default function PIDXMLStructureValidator() {
  const [pidXml, setPidXml] = useState<string>(SAMPLE_PID_XML);
  const [copied, setCopied] = useState(false);

  const analysis = useMemo(() => {
    const issues: string[] = [];
    const highlights: string[] = [];

    if (!pidXml.trim()) {
      return { isValid: false, issues: ['PID block is empty'], highlights: [] };
    }

    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(pidXml, 'application/xml');

      const parserErr = doc.querySelector('parsererror');
      if (parserErr) {
        return { isValid: false, issues: ['Malformed XML syntax in PID block'], highlights: [] };
      }

      const root = doc.documentElement;
      if (root.tagName !== 'Pid') {
        issues.push(`Expected root tag '<Pid>', found '<${root.tagName}>'`);
      }

      const ts = root.getAttribute('ts');
      if (!ts) {
        issues.push("Missing timestamp attribute 'ts' in '<Pid>'");
      } else {
        highlights.push(`Timestamp: ${ts}`);
      }

      const ver = root.getAttribute('ver');
      if (ver !== '2.0') {
        issues.push(`Version error: 'ver' must strictly be '2.0' (found: '${ver}')`);
      } else {
        highlights.push("PID version: 2.0");
      }

      // Check Demo
      const demoNode = doc.querySelector('Demo');
      if (demoNode) {
        const piNode = demoNode.querySelector('Pi');
        const paNode = demoNode.querySelector('Pa');
        if (piNode) {
          highlights.push("Personal Identity (<Pi>) block present");
          const dob = piNode.getAttribute('dob');
          if (dob && !/^\d{4}(-\d{2}-\d{2})?$/.test(dob)) {
            issues.push(`<Pi> 'dob' must be YYYY-MM-DD or YYYY (found '${dob}'; error 902)`);
          }
          const ms = piNode.getAttribute('ms');
          if (ms && ms !== 'E' && ms !== 'P') issues.push(`<Pi> 'ms' must be 'E' (exact) or 'P' (partial) (found '${ms}')`);
          const mv = piNode.getAttribute('mv');
          if (mv && !(Number(mv) >= 1 && Number(mv) <= 100)) issues.push(`<Pi> 'mv' must be 1-100 (found '${mv}'; error 910)`);
        }
        if (paNode) highlights.push("Postal Address (<Pa>) block present");
      }

      // Check Bios
      const biosNode = doc.querySelector('Bios');
      if (biosNode) {
        const bioNodes = biosNode.querySelectorAll('Bio');
        highlights.push(`Biometric records: ${bioNodes.length} modality block(s) detected`);

        if (!biosNode.getAttribute('dih')) {
          issues.push("<Bios>: missing 'dih' (device info hash) required for registered devices (error 558 if invalid)");
        }

        const fidCount = Array.from(bioNodes).filter((b) => b.getAttribute('type') === 'FID').length;
        if (fidCount > 1) issues.push('Only one FID (face image) record is allowed (error 316)');
        if (bioNodes.length > 10 + 2 + 1) issues.push('Too many biometric records in one request');

        const seen = new Set<string>();
        bioNodes.forEach((bio, idx) => {
          const type = bio.getAttribute('type') || '';
          const posh = bio.getAttribute('posh') || '';
          const allowed = POSH_BY_TYPE[type];
          if (!allowed) {
            issues.push(`Bio[${idx}]: invalid 'type' '${type}'. Use FMR (finger minutiae), FIR (finger image), IIR (iris image) or FID (face image)`);
          } else if (!posh) {
            issues.push(`Bio[${idx}]: missing 'posh' (position, e.g. ${allowed.slice(0, 2).join(', ')})`);
          } else if (!allowed.includes(posh)) {
            issues.push(`Bio[${idx}]: 'posh' '${posh}' is not valid for type ${type}; allowed: ${allowed.join(', ')} (error 572)`);
          }
          if (posh && posh !== 'UNKNOWN') {
            const key = `${type === 'FIR' ? 'FMR' : type}:${posh}`;
            if (seen.has(key)) issues.push(`Bio[${idx}]: duplicate ${posh} (error 310/311)`);
            seen.add(key);
          }
          if (!bio.getAttribute('bs')) {
            issues.push(`Bio[${idx}]: missing 'bs' (registered device signature over the biometric)`);
          }
        });
        if (Array.from(bioNodes).some((b) => b.getAttribute('type') === 'FMR') && Array.from(bioNodes).some((b) => b.getAttribute('type') === 'FIR')) {
          issues.push('FMR and FIR cannot be used in the same transaction (error 312)');
        }
      }

      // Security Check: Plaintext vs Encrypted warning
      issues.push("SECURITY NOTICE: A PID block must never be transmitted or stored unencrypted. The RD Service encrypts it with the session key (AES-256) and it travels inside '<Data type=\"X\">'. Do not paste real biometric data into any web tool.");

      return {
        isValid: issues.filter(i => !i.startsWith('SECURITY NOTICE')).length === 0,
        issues,
        highlights
      };
    } catch (err: unknown) {
      return { isValid: false, issues: [err instanceof Error ? err.message : String(err)], highlights: [] };
    }
  }, [pidXml]);

  const handleCopy = () => {
    void navigator.clipboard.writeText(pidXml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8">
      <ComplianceDisclaimer sources="the PID 2.0 block described in UIDAI's Aadhaar Authentication API 2.5 specification. Structural checks only; biometric data quality and ISO 19794 conformance are not tested" />
      {/* Top Action Toolbar */}
      <div className="saas-card bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/20 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/20 flex items-center gap-1.5">
            <Fingerprint className="w-3.5 h-3.5" />
            <span>UIDAI PID 2.0 Block Structure Check</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20">
          <ShieldCheck className="w-4 h-4" />
          <span>Structure check only</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Editor (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="saas-card p-6 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <FileCode className="w-4 h-4 text-amber-600" />
                Raw PID XML Block
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPidXml(SAMPLE_PID_XML)}
                  className="text-xs text-amber-600 hover:text-amber-700 font-semibold"
                >
                  Load Sample PID
                </button>
                <button
                  onClick={handleCopy}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  title="Copy XML"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <textarea
              value={pidXml}
              onChange={e => setPidXml(e.target.value)}
              rows={14}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
            />
          </div>
        </div>

        {/* Right Column: Inspection Results (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="saas-card p-6 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Structure Assessment
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  analysis.isValid
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                {analysis.isValid ? 'NO STRUCTURAL ISSUES FOUND' : 'ACTION REQUIRED'}
              </span>
            </div>

            {/* Highlights */}
            {analysis.highlights.length > 0 && (
              <div className="space-y-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                {analysis.highlights.map((h, i) => (
                  <div key={i} className="flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Issues & Warnings */}
            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2 text-xs">
              {analysis.issues.map((iss, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-lg flex items-start gap-2 ${
                    iss.startsWith('SECURITY NOTICE')
                      ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/20'
                      : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {iss.startsWith('SECURITY NOTICE') ? (
                    <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{iss}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
