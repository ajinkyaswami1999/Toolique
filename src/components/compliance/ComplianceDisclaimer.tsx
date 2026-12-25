import { Info } from 'lucide-react';

/** Date the legal references in the compliance tools were last reviewed. */
export const COMPLIANCE_LAST_REVIEWED = '25 December 2026';

interface ComplianceDisclaimerProps {
  /** Official instruments the tool relies on, e.g. "DPDP Act 2023 and DPDP Rules 2025". */
  sources?: string;
  className?: string;
}

/**
 * Shared banner shown on every compliance tool: these tools are self-assessment
 * aids, not legal advice or certification.
 */
export default function ComplianceDisclaimer({ sources, className = '' }: ComplianceDisclaimerProps) {
  return (
    <div
      role="note"
      className={`flex items-start gap-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200 ${className}`}
    >
      <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
      <p>
        <strong>Self-assessment aid, not legal advice or certification.</strong>{' '}
        Results are indicative only and do not establish compliance.
        {sources ? <> Based on {sources}.</> : null} Legal references last reviewed {COMPLIANCE_LAST_REVIEWED}; always verify
        with the current official text and consult a qualified professional before relying on the output.
      </p>
    </div>
  );
}
