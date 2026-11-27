// Multi-Format RCC Report Generator (PDF, Excel .xlsx, CSV, JSON Project Export)

import * as XLSX from 'xlsx';
import { downloadPdfReport } from '../pdf';
import type { BBSRowCalculated, BBSSummaryResult } from './bbsCalculator';
import type { ConsolidatedBOQTotals, ProjectFloor, RCCBOQMemberItem } from './boqCalculator';
import type { ConcreteMaterialBreakdown, ConcreteMixMode } from './concreteCalculator';
import type { RCCCostMarkupConfig, RCCProjectCostBreakdown } from './costEstimator';
import type { MaterialProcurementSchedule, RCCRateSettings } from './materialCalculator';
import type { ShutteringCalculationResult, ShutteringMaterialType } from './shutteringCalculator';
import type { UnitMode } from './unitConverter';

export interface RCCProjectMetadata {
  projectName: string;
  clientName: string;
  projectLocation: string;
  projectType: string;
  calculationDate: string;
  unitMode: UnitMode;
}

export interface RCCReportPayload {
  project: RCCProjectMetadata;
  floors: ProjectFloor[];
  boqItems: RCCBOQMemberItem[];
  consolidatedTotals: ConsolidatedBOQTotals;
  activeConcrete: ConcreteMaterialBreakdown;
  activeMixMode: ConcreteMixMode;
  activeShuttering: ShutteringCalculationResult;
  shutteringMaterialType: ShutteringMaterialType;
  shutteringReuseCycles: number;
  bbsSummary: BBSSummaryResult;
  procurement: MaterialProcurementSchedule;
  costBreakdown: RCCProjectCostBreakdown;
  rates: RCCRateSettings;
  markups: RCCCostMarkupConfig;
}

function safeSlug(text: string): string {
  return (text || 'Toolique_RCC_Project')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function csvEscape(v: string | number): string {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportRCCToExcel(payload: RCCReportPayload): void {
  const { project, floors, boqItems, consolidatedTotals, bbsSummary, procurement, costBreakdown, markups } = payload;
  const wb = XLSX.utils.book_new();

  // 1. Project Summary & Cost Estimate
  const summaryRows: (string | number)[][] = [
    ['TOOLIQUE INDIA — RCC ESTIMATION, BBS & STRUCTURAL BOQ REPORT'],
    ['Project Name', project.projectName],
    ['Client Name', project.clientName || 'N/A'],
    ['Location', project.projectLocation || 'N/A'],
    ['Project Type', project.projectType],
    ['Calculation Date', project.calculationDate],
    ['Unit System', project.unitMode === 'metric' ? 'Metric (m / mm)' : 'Imperial (ft / in)'],
    ['Disclaimer', 'Preliminary quantity & reinforcement estimation only — NOT a verified structural design.'],
    [''],
    ['CONSOLIDATED QUANTITIES', 'VALUE'],
    ['Total RCC Members in BOQ', consolidatedTotals.itemCount],
    ['Total Concrete Volume (incl. wastage) (m³)', consolidatedTotals.totalConcreteM3],
    ['Total Cement (50kg Bags)', consolidatedTotals.totalCementBags],
    ['Total Sand (Brass)', consolidatedTotals.totalSandBrass],
    ['Total Coarse Aggregate (Brass)', consolidatedTotals.totalAggBrass],
    ['Total TMT Steel (kg)', procurement.steel.procurementKg],
    ['Total TMT Steel (MT)', procurement.steel.tonnes],
    ['Total Shuttering Area (sq.ft)', consolidatedTotals.totalShutteringSqFt],
    [''],
    ['DETAILED PROJECT COST ESTIMATE', 'AMOUNT (INR)'],
    ['Concrete Material (Cement, Sand, Agg, Admix, Water)', costBreakdown.concreteMaterialCost],
    ['TMT Reinforcement Steel', costBreakdown.tmtSteelCost],
    ['Shuttering Formwork Material (Amortized)', costBreakdown.shutteringMaterialCost],
    ['GI Binding Wire', costBreakdown.bindingWireCost],
    ['Material Subtotal', costBreakdown.materialSubtotal],
    ['Concrete & Curing Labour', costBreakdown.concreteLabourCost],
    ['Rebar Bending & Fixing Labour', costBreakdown.steelLabourCost],
    ['Shuttering Carpentry Labour', costBreakdown.shutteringLabourCost],
    ['Labour Subtotal', costBreakdown.labourSubtotal],
    ['Equipment & Machinery', costBreakdown.equipmentSubtotal],
    ['Transportation & Handling', costBreakdown.transportationCost],
    ['Miscellaneous (Cover Blocks & Sundries)', costBreakdown.miscellaneousCost],
    ['Direct Construction Cost', costBreakdown.directConstructionCost],
    [`Overheads (${markups.overheadsPercent}%)`, costBreakdown.overheadsAmount],
    [`Contingency (${markups.contingencyPercent}%)`, costBreakdown.contingencyAmount],
    ['Pre-Tax Project Subtotal', costBreakdown.preTaxTotal],
    [`GST (${markups.gstPercent}%)`, costBreakdown.gstAmount],
    ['GRAND TOTAL ESTIMATED PROJECT COST', costBreakdown.grandTotal],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Project Cost Estimate');

  // 2. Structural Member BOQ
  const boqHeaders = [
    'Item #', 'Floor', 'Category', 'Structural Member', 'Description', 'Dimensions',
    'Units', 'Mix Grade', 'Steel %', 'Concrete (m³)', 'Steel (kg)', 'Shuttering (m²)',
    'Material Cost (₹)', 'Labour Cost (₹)', 'Total Cost (₹)',
  ];
  const boqRows = boqItems.map((it) => [
    it.itemNumber, it.floorName, it.category, it.memberLabel, it.description, it.dimensionsText,
    it.quantity, it.mixGrade, it.steelPercent, it.concreteVolM3, it.steelKg, it.shutteringAreaSqM,
    it.materialCost, it.labourCost, it.totalCost,
  ]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([boqHeaders, ...boqRows]), 'Structural Member BOQ');

  // 3. Detailed Reinforcement BBS
  const bbsHeaders = [
    'Bar Mark', 'Member Name', 'Diameter (mm)', 'Shape', 'No. of Bars',
    'Cutting Length (m)', 'Total Length (m)', 'Unit Wt (kg/m)', 'Net Weight (kg)', 'Formula',
  ];
  const bbsRows = bbsSummary.rows.map((r: BBSRowCalculated) => [
    r.barMark, r.memberName, r.diameterMm, r.shape, r.computedBarCount,
    r.effectiveCuttingLengthM, r.totalLengthM, r.unitWeightKgPerM, r.totalWeightKg, r.formulaBreakdown,
  ]);
  const bbsSummaryFooter = [
    [],
    ['BBS DIAMETER SUMMARY', 'Bars', 'Total Length (m)', 'Unit Wt (kg/m)', 'Net Wt (kg)', 'Procurement Wt (kg)', 'Tonnes (MT)'],
    ...bbsSummary.byDiameter.map((d) => [
      `Ø${d.diameterMm} mm`, d.barCount, d.totalLengthM, d.unitWeightKgPerM, d.netWeightKg, d.procurementWeightKg, d.tonnes,
    ]),
    ['Binding Wire (kg)', bbsSummary.bindingWireKg, '', 'Wastage %', bbsSummary.wastagePercent, 'Total Proc. Steel (kg)', bbsSummary.procurementSteelKg],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([bbsHeaders, ...bbsRows, ...bbsSummaryFooter]), 'Detailed BBS');

  // 4. Concrete & Shuttering Statement
  const stmtRows: (string | number)[][] = [
    ['FLOOR-WISE CONCRETE, STEEL, SHUTTERING & COST SUMMARY'],
    ['Floor', 'Members', 'Concrete (m³)', 'Cement (Bags)', 'Steel (kg)', 'Shuttering (m²)', 'Shuttering (sq.ft)', 'Total Cost (₹)'],
    ...floors.map((fl) => {
      const fItems = boqItems.filter((it) => it.floorId === fl.id);
      return [
        fl.name,
        fItems.length,
        Number(fItems.reduce((a, b) => a + b.concreteVolM3, 0).toFixed(3)),
        fItems.reduce((a, b) => a + b.cementBags, 0),
        fItems.reduce((a, b) => a + b.steelKg, 0),
        Number(fItems.reduce((a, b) => a + b.shutteringAreaSqM, 0).toFixed(2)),
        fItems.reduce((a, b) => a + b.shutteringAreaSqFt, 0),
        fItems.reduce((a, b) => a + b.totalCost, 0),
      ];
    }),
    [''],
    ['SHUTTERING FORMWORK STATEMENT'],
    ['Formwork Material', payload.shutteringMaterialType],
    ['Reuse Cycles', payload.shutteringReuseCycles],
    ['Net Contact Area (m² / sq.ft)', `${payload.activeShuttering.netContactAreaSqM} m² / ${payload.activeShuttering.netContactAreaSqFt} sq.ft`],
    ['8×4 Plywood Sheets (32 sq.ft)', payload.activeShuttering.plywoodSheets32SqFt],
    ['Telescopic Props (est.)', payload.activeShuttering.propsCount],
    ['Mould Release Oil (L)', payload.activeShuttering.formworkOilLiters],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(stmtRows), 'Floor & Shuttering Statement');

  // 5. Material Procurement Schedule
  const procHeaders = ['Material / Item', 'Required Qty', 'Procurement Qty', 'Unit', 'Specs / Notes', 'Rate (₹)', 'Total Cost (₹)'];
  const procRows = procurement.rows.map((r) => [
    r.name, r.requiredQty, r.procurementQty, r.unit, r.secondaryText, r.rate, r.totalCost,
  ]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([procHeaders, ...procRows]), 'Material Procurement');

  XLSX.writeFile(wb, `${safeSlug(project.projectName)}_RCC_BOQ_${project.calculationDate}.xlsx`);
}

export function exportRCCToCSV(payload: RCCReportPayload): void {
  const headers = [
    'Item #', 'Floor', 'Category', 'Structural Member', 'Description', 'Units',
    'Mix Grade', 'Steel %', 'Concrete (m3)', 'Steel (kg)', 'Shuttering (m2)',
    'Material Cost (INR)', 'Labour Cost (INR)', 'Total Cost (INR)',
  ];
  const rows = payload.boqItems.map((it) =>
    [
      it.itemNumber, it.floorName, it.category, it.memberLabel, it.description, it.quantity,
      it.mixGrade, it.steelPercent, it.concreteVolM3, it.steelKg, it.shutteringAreaSqM,
      it.materialCost, it.labourCost, it.totalCost,
    ]
      .map(csvEscape)
      .join(',')
  );

  const csv = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug(payload.project.projectName)}_RCC_BOQ.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportRCCToPDF(payload: RCCReportPayload): void {
  const { project, boqItems, consolidatedTotals, bbsSummary, procurement, costBreakdown, markups } = payload;

  const boqTableRows = boqItems.map((it) => ({
    no: String(it.itemNumber),
    floor: it.floorName,
    desc: `${it.memberLabel}: ${it.description}`,
    conc: `${it.concreteVolM3.toFixed(2)} m³`,
    steel: `${it.steelKg.toLocaleString()} kg`,
    shut: `${it.shutteringAreaSqM.toFixed(1)} m²`,
    total: `₹${it.totalCost.toLocaleString('en-IN')}`,
  }));

  const procTableRows = procurement.rows.map((r) => ({
    name: r.name,
    req: `${r.requiredQty} ${r.unit}`,
    proc: `${r.procurementQty} ${r.unit}`,
    rate: `₹${r.rate.toLocaleString('en-IN')}`,
    cost: `₹${r.totalCost.toLocaleString('en-IN')}`,
  }));

  const bbsTableRows = bbsSummary.rows.map((r) => ({
    mark: r.barMark,
    member: r.memberName,
    dia: `Ø${r.diameterMm}mm`,
    bars: String(r.computedBarCount),
    cut: `${r.effectiveCuttingLengthM} m`,
    tot: `${r.totalLengthM} m`,
    wt: `${r.totalWeightKg} kg`,
  }));

  downloadPdfReport({
    title: 'RCC Structural Estimation, BBS & BOQ Report',
    subtitle: 'IS 456:2000, IS 10262, IS 1786 & IS 2502 Preliminary Engineering Report',
    category: 'civil',
    complianceBadge: 'IS 456 • IS 10262 • IS 2502',
    referenceId: `RCC-${project.calculationDate.replace(/-/g, '')}`,
    theme: 'brand',
    project: {
      projectName: project.projectName,
      clientName: project.clientName || 'N/A',
      location: project.projectLocation || 'India',
      date: project.calculationDate,
      notes: `Type: ${project.projectType} | Units: ${project.unitMode.toUpperCase()} | Floors: ${payload.floors.length}`,
    },
    parameters: [
      { label: 'Concrete Mix Mode', value: `${payload.activeMixMode.toUpperCase()} (${payload.activeConcrete.grade})` },
      { label: 'Total Concrete Volume', value: `${consolidatedTotals.totalConcreteM3} m³` },
      { label: 'Total TMT Steel', value: `${procurement.steel.procurementKg.toLocaleString()} kg (${procurement.steel.tonnes} MT)` },
      { label: 'Shuttering Area', value: `${consolidatedTotals.totalShutteringSqM} m² (${consolidatedTotals.totalShutteringSqFt.toLocaleString()} sq.ft)` },
      { label: 'Overheads / Contingency', value: `${markups.overheadsPercent}% / ${markups.contingencyPercent}%` },
      { label: 'GST Applied', value: `${markups.gstPercent}%` },
    ],
    kpis: [
      {
        label: 'Grand Total Project Cost',
        value: `₹${costBreakdown.grandTotal.toLocaleString('en-IN')}`,
        subtext: `₹${costBreakdown.costPerCumConcrete.toLocaleString('en-IN')} / m³ concrete`,
        highlight: true,
      },
      {
        label: 'Direct Construction Cost',
        value: `₹${costBreakdown.directConstructionCost.toLocaleString('en-IN')}`,
        subtext: `Mat ₹${costBreakdown.materialSubtotal.toLocaleString('en-IN')} + Lab ₹${costBreakdown.labourSubtotal.toLocaleString('en-IN')}`,
      },
      {
        label: 'Cement & Aggregates',
        value: `${procurement.cement.bags} Bags`,
        subtext: `Sand ${procurement.sand.brass} Brass • Agg ${procurement.aggregate.brass} Brass`,
      },
      {
        label: 'TMT Steel & Binding Wire',
        value: `${procurement.steel.tonnes} MT`,
        subtext: `Binding Wire: ${procurement.steel.bindingWireKg} kg`,
      },
    ],
    tables: [
      ...(boqTableRows.length > 0
        ? [
            {
              title: '1. Structural Member BOQ Schedule',
              badge: `${boqTableRows.length} ITEMS`,
              columns: [
                { header: '#', dataKey: 'no', width: 10 },
                { header: 'Floor', dataKey: 'floor', width: 26 },
                { header: 'Member Description', dataKey: 'desc', width: 64 },
                { header: 'Concrete', dataKey: 'conc', width: 22, align: 'right' as const },
                { header: 'Steel', dataKey: 'steel', width: 22, align: 'right' as const },
                { header: 'Shutter', dataKey: 'shut', width: 20, align: 'right' as const },
                { header: 'Total (₹)', dataKey: 'total', width: 24, align: 'right' as const },
              ],
              rows: boqTableRows,
              totalsRow: [
                { dataKey: 'desc', value: 'CONSOLIDATED MEMBER DIRECT TOTAL' },
                { dataKey: 'total', value: `₹${consolidatedTotals.totalCost.toLocaleString('en-IN')}` },
              ],
            },
          ]
        : []),
      {
        title: '2. Material Procurement & Execution Schedule',
        badge: 'PROCUREMENT',
        columns: [
          { header: 'Material / Resource', dataKey: 'name', width: 70 },
          { header: 'Required', dataKey: 'req', width: 28, align: 'right' as const },
          { header: 'Procurement', dataKey: 'proc', width: 32, align: 'right' as const },
          { header: 'Rate', dataKey: 'rate', width: 26, align: 'right' as const },
          { header: 'Amount (₹)', dataKey: 'cost', width: 32, align: 'right' as const },
        ],
        rows: procTableRows,
        totalsRow: [
          { dataKey: 'name', value: 'GRAND TOTAL (INCL. OVERHEAD, CONTINGENCY & GST)' },
          { dataKey: 'cost', value: `₹${costBreakdown.grandTotal.toLocaleString('en-IN')}` },
        ],
      },
      ...(bbsTableRows.length > 0
        ? [
            {
              title: '3. Bar Bending Schedule (BBS) — Weight = D² / 162',
              badge: 'IS 2502',
              columns: [
                { header: 'Mark', dataKey: 'mark', width: 18 },
                { header: 'Member', dataKey: 'member', width: 46 },
                { header: 'Dia', dataKey: 'dia', width: 18 },
                { header: 'Bars', dataKey: 'bars', width: 16, align: 'right' as const },
                { header: 'Cut Len', dataKey: 'cut', width: 24, align: 'right' as const },
                { header: 'Total Len', dataKey: 'tot', width: 28, align: 'right' as const },
                { header: 'Weight', dataKey: 'wt', width: 32, align: 'right' as const },
              ],
              rows: bbsTableRows,
              totalsRow: [
                { dataKey: 'member', value: `TOTAL BBS STEEL (INCL. ${bbsSummary.wastagePercent}% WASTAGE)` },
                { dataKey: 'wt', value: `${bbsSummary.procurementSteelKg} kg` },
              ],
            },
          ]
        : []),
    ],
    sections: [
      {
        title: 'Engineering Assumptions & Standards Referenced',
        badge: 'IS CODES',
        bullets: [
          'IS 456:2000 (Plain & Reinforced Concrete): Dry volume factor 1.54; nominal mix permitted up to M20 only; minimum M20 for RCC.',
          'IS 10262:2019 (Concrete Mix Proportioning): Design mix batching used for M25–M40 or approved lab mix designs.',
          'IS 1786:2008 & IS 2502: Theoretical rebar weight = D² / 162 kg/m; shape-specific bend allowances & lap lengths.',
          'IS 13920 (Ductile Detailing), IS 383 (Aggregates), and IS 875 (Design Loads) referenced for detailing boundaries.',
        ],
      },
    ],
    disclaimers: [
      'PRELIMINARY ESTIMATION ONLY: Default steel percentages and sample preset member sizes do NOT establish a structurally safe design.',
      'All structural drawings, bar bending schedules, soil bearing capacities, and mix designs must be certified by a licensed structural engineer before site execution.',
    ],
    includeSignoff: true,
    fileName: `${safeSlug(project.projectName)}_RCC_Report_${project.calculationDate}.pdf`,
  });
}
