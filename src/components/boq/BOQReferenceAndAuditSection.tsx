import { AlertTriangle, BookOpen, Calculator, Layers, ShieldAlert } from 'lucide-react';
import type { StructureParameters } from '../../data/boqPresets';
import { REGIONAL_RATE_PROFILES, type GlobalRateConfig } from '../../data/boqRegionalRates';

interface BOQReferenceAndAuditSectionProps {
  parameters: StructureParameters;
  rateConfig: GlobalRateConfig;
}

export default function BOQReferenceAndAuditSection({
  parameters,
  rateConfig,
}: BOQReferenceAndAuditSectionProps) {
  const region = REGIONAL_RATE_PROFILES.find((r) => r.id === rateConfig.regionId);

  return (
    <div className="space-y-5">
      {/* Engineering Methodology & IS 1200 Reference Grid */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <span className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
            <BookOpen className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Calculation Methodology, Assumptions &amp; IS 1200 Standards Reference
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Transparent formulas, measurement conventions, and engineering safeguards
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-zinc-600 dark:text-zinc-400">
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-white">
              <Calculator className="w-3.5 h-3.5 text-teal-600" />
              <span>Quantity Measurement Formulas</span>
            </div>
            <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
              <li><strong>RCC Concrete:</strong> Volume = Length × Width × Thickness × Units (dry factor 1.54 per IS 456:2000).</li>
              <li><strong>Steel Rebar (IS 1786):</strong> Weight (Kg) = (D² / 162.28) × Length (m) × Units. Measured separately from concrete to avoid double counting.</li>
              <li><strong>Brickwork (IS 1200 Pt-3):</strong> Net Volume = (Length × Height × Thickness × Units) − Opening Deductions (mortar dry factor 1.33).</li>
              <li><strong>Plastering &amp; Painting (IS 1200 Pt-12/13):</strong> Net Area = (Wall Surface Area) − Openings Area.</li>
              <li><strong>Flooring (IS 1200 Pt-11):</strong> Area = Length × Width × Floors (+ configurable cutting wastage once on material).</li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-white">
              <Layers className="w-3.5 h-3.5 text-teal-600" />
              <span>Active Project Assumptions &amp; Standards</span>
            </div>
            <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
              <li><strong>Structure Profile:</strong> {parameters.buildingConfig.replace(/_/g, ' ')} • {parameters.structuralSystem.replace(/_/g, ' ')} • {parameters.foundationType.replace(/_/g, ' ')}.</li>
              <li><strong>Grades:</strong> Concrete {parameters.concreteGrade}, Reinforcement {parameters.steelGrade}, Walls {parameters.externalWallThicknessIn}&quot; ext / {parameters.internalWallThicknessIn}&quot; int.</li>
              <li><strong>Regional Baseline:</strong> {region?.name || 'Custom'} ({region?.source || 'User Defined'}, updated {region?.lastUpdated || 'N/A'}).</li>
              <li><strong>IS 1200 Reference Parts:</strong> Pt-1 (Earthwork), Pt-2 (Concrete), Pt-3 (Brickwork), Pt-5 (Formwork), Pt-8 (Steelwork), Pt-11 (Flooring), Pt-12 (Plastering), Pt-13 (Painting), Pt-16/19/20 (MEP).</li>
            </ul>
          </div>
        </div>

        {/* Semantic Quick-Reference Engineering Table (AEO / Citation Friendly) */}
        <div className="overflow-x-auto rounded-2xl border border-zinc-200/70 dark:border-zinc-800/70">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200/70 dark:border-zinc-800/70 text-[10px] font-black uppercase tracking-wider text-zinc-500">
                <th className="py-2 px-3">Engineering Parameter / Standard</th>
                <th className="py-2 px-3">Formula / Benchmark Value</th>
                <th className="py-2 px-3">Standard / Trade Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 text-zinc-600 dark:text-zinc-400">
              <tr>
                <td className="py-2 px-3 font-semibold text-zinc-800 dark:text-zinc-200">TMT Rebar Unit Weight (8mm / 10mm / 12mm / 16mm / 20mm)</td>
                <td className="py-2 px-3 font-mono">D² / 162.28 → 0.394 / 0.616 / 0.887 / 1.578 / 2.465 kg/m</td>
                <td className="py-2 px-3">IS 1786:2008 (Steel density 7,850 kg/m³)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold text-zinc-800 dark:text-zinc-200">Dry-to-Wet Volume Multipliers</td>
                <td className="py-2 px-3 font-mono">Concrete: 1.54 | Masonry Mortar: 1.33 | Plaster: 1.60</td>
                <td className="py-2 px-3">IS 456:2000 &amp; IS 2212</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold text-zinc-800 dark:text-zinc-200">Indian Trade Unit Conversions</td>
                <td className="py-2 px-3 font-mono">1 Brass = 100 Cft = 2.8317 m³ | 1 m² = 10.7639 sq.ft | 1 Bag = 50 kg</td>
                <td className="py-2 px-3">IS 1200 &amp; CPWD DSR Conventions</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Mandatory Engineering Accuracy Disclaimer */}
        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <div className="font-bold flex items-center gap-1.5">
              <span>Engineering Accuracy &amp; Professional Verification Disclaimer</span>
            </div>
            <p>
              This BOQ calculator provides <strong>preliminary parametric estimates</strong> based on configurable thumb-rules and indicative reference rates. It is <strong>not</strong> a substitute for structural engineering design, geotechnical soil investigation, or a certified quantity survey. Items marked with <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-amber-200/70 dark:bg-amber-900/60 text-[10px] font-bold"><AlertTriangle className="w-2.5 h-2.5" /> Verify</span> (foundations, RCC members, rebar quantities, HVAC loads, fire protection, lifts) must be validated by licensed engineers prior to procurement or execution.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
