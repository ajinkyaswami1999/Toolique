// Client-Side Multi-Format BOQ Export Engine (Excel 10-Sheet, PDF, CSV, JSON, Detailed Text)
// Zero backend dependencies; all processing happens locally in the user's browser.

import * as XLSX from 'xlsx';
import {
  BOQ_CATEGORIES,
  type ExcelSheetGroup,
} from '../data/boqCatalog';
import {
  SPEC_MULTIPLIERS,
  type StructureParameters,
} from '../data/boqPresets';
import {
  REGIONAL_RATE_PROFILES,
  type GlobalRateConfig,
} from '../data/boqRegionalRates';
import type { CivilRateKey } from '../data/civilRatesData';
import type {
  BOQLineItem,
  BaselineStructuralSummary,
  ExpandedMaterialTakeoff,
  ProjectCostDashboard,
} from './boqCalculationEngine';
import { downloadPdfReport } from './pdf';

export interface BOQExportPayload {
  projectName: string;
  presetName: string;
  parameters: StructureParameters;
  rateConfig: GlobalRateConfig;
  prices: Record<CivilRateKey, number>;
  enabledCategoryIds: string[];
  items: BOQLineItem[];
  baselineStructural: BaselineStructuralSummary;
  expandedTakeoff: ExpandedMaterialTakeoff;
  dashboard: ProjectCostDashboard;
}

function safeSlug(name: string): string {
  return (name || 'Toolique_BOQ')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getActiveItems(payload: BOQExportPayload): BOQLineItem[] {
  return payload.items.filter(
    (it) => it.included && payload.enabledCategoryIds.includes(it.categoryId)
  );
}

// -------------------------------------------------------------
// 1. 10-Sheet Microsoft Excel Workbook (.xlsx)
// -------------------------------------------------------------
export function exportBOQToExcel(payload: BOQExportPayload): void {
  const { parameters, rateConfig, dashboard, expandedTakeoff, baselineStructural } = payload;
  const activeItems = getActiveItems(payload);
  const regionProfile = REGIONAL_RATE_PROFILES.find((r) => r.id === rateConfig.regionId);
  const today = new Date().toISOString().slice(0, 10);

  const wb = XLSX.utils.book_new();

  // Sheet 1: Project Summary
  const summaryRows: (string | number)[][] = [
    ['TOOLIQUE INDIA — BILL OF QUANTITIES (BOQ) PRELIMINARY ESTIMATE'],
    ['Generated Date', today],
    ['Project / Preset', payload.projectName || payload.presetName],
    ['Region Profile', regionProfile ? `${regionProfile.name} (${regionProfile.state})` : 'Custom'],
    ['Disclaimer', 'Preliminary engineering estimate based on configurable assumptions. Not a certified structural design or quantity survey.'],
    [''],
    ['BUILDING & STRUCTURE PARAMETERS', 'VALUE'],
    ['Plot Area (Sq Ft)', parameters.plotAreaSqFt],
    ['Building Footprint Area (Sq Ft)', parameters.footprintAreaSqFt],
    ['Total Built-up Area (Sq Ft)', parameters.builtUpAreaSqFt],
    ['Total Built-up Area (Sq M)', Number((parameters.builtUpAreaSqFt * 0.092903).toFixed(2))],
    ['Above-Ground Floors', parameters.floors],
    ['Basement Floors', parameters.basementFloors],
    ['Typical Floor Height (Ft)', parameters.floorHeightFt],
    ['Building Configuration', parameters.buildingConfig],
    ['Foundation Type', parameters.foundationType],
    ['Structural System', parameters.structuralSystem],
    ['Specification Grade', SPEC_MULTIPLIERS[parameters.spec].label],
    ['Concrete / Steel Grade', `${parameters.concreteGrade} / ${parameters.steelGrade}`],
    ['Roof Type', parameters.roofType],
    [''],
    ['PROJECT COST DASHBOARD SUMMARY', 'AMOUNT (INR)'],
    ['Total Structural Cost (Direct)', dashboard.byGroup.structural],
    ['Total Civil Cost (Direct)', dashboard.byGroup.civil],
    ['Total Finishing Cost (Direct)', dashboard.byGroup.finishing],
    ['Total Electrical & ELV & Lifts Cost (Direct)', dashboard.byGroup.electrical],
    ['Total Plumbing & Drainage Cost (Direct)', dashboard.byGroup.plumbing],
    ['Total HVAC Cost (Direct)', dashboard.byGroup.hvac],
    ['Total Fire Fighting Cost (Direct)', dashboard.byGroup.fire],
    ['Total External Development Cost (Direct)', dashboard.byGroup.external],
    ['DIRECT CONSTRUCTION COST (SUBTOTAL)', dashboard.directConstructionCost],
    [`Overhead (${rateConfig.overheadPercent}%)`, dashboard.overheadAmount],
    [`Contractor Profit (${rateConfig.contractorProfitPercent}%)`, dashboard.contractorProfitAmount],
    [`Contingency (${rateConfig.contingencyPercent}%)`, dashboard.contingencyAmount],
    ['PRE-TAX PROJECT SUBTOTAL', dashboard.preTaxSubtotal],
    [`GST (${rateConfig.gstPercent}%)`, dashboard.gstAmount],
    ['GRAND TOTAL ESTIMATED PROJECT COST', dashboard.totalEstimatedProjectCost],
    ['Estimated Cost per Sq Ft', dashboard.costPerSqFt],
    ['Estimated Cost per Sq M', dashboard.costPerSqm],
    ['Reconciliation Check Delta', dashboard.reconciliationDiff],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Project Summary');

  // Sheets 2 to 7: Categorized BOQ Sheets
  const sheetHeaders = [
    'Item Code',
    'Category',
    'Item Name',
    'Specification',
    'Unit',
    'Length',
    'Width',
    'Height/Depth',
    'No. of Units',
    'Deduction',
    'Calculated Qty',
    'Wastage %',
    'Procurement Qty',
    'Material Rate (₹)',
    'Labour Rate (₹)',
    'Equipment Rate (₹)',
    'Transport Rate (₹)',
    'Total Direct Rate (₹)',
    'Total Direct Amount (₹)',
    'Formula / Measurement',
    'IS 1200 Ref',
    'Engg. Verification',
  ];

  const sheetGroups: ExcelSheetGroup[] = [
    'Structural BOQ',
    'Civil BOQ',
    'Finishing BOQ',
    'Electrical BOQ',
    'Plumbing BOQ',
    'HVAC & Fire BOQ',
  ];

  for (const sheetName of sheetGroups) {
    const groupCatIds = BOQ_CATEGORIES.filter((c) => c.excelSheet === sheetName).map((c) => c.id);
    const groupItems = activeItems.filter((it) => groupCatIds.includes(it.categoryId));

    const rows = groupItems.map((it) => {
      const catName = BOQ_CATEGORIES.find((c) => c.id === it.categoryId)?.name || it.categoryId;
      return [
        it.code,
        catName,
        it.name,
        it.specification,
        it.unit,
        it.length,
        it.width,
        it.height,
        it.count,
        it.deduction,
        it.calculatedQuantity,
        it.wastagePercent,
        it.procurementQuantity,
        it.effectiveMaterialRate,
        it.effectiveLabourRate,
        it.effectiveEquipmentRate,
        it.effectiveTransportRate,
        it.totalRate,
        it.totalAmount,
        it.formulaExpression,
        it.is1200Ref,
        it.requiresEngineeringVerification ? 'Required' : 'Standard',
      ];
    });

    const groupTotal = Number(groupItems.reduce((a, b) => a + b.totalAmount, 0).toFixed(2));
    const sheetData = [
      sheetHeaders,
      ...(rows.length > 0 ? rows : [['—', 'No items selected in this scope', '', '', '', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '']]),
      ['', '', `TOTAL ${sheetName.toUpperCase()} (DIRECT COST)`, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', groupTotal, '', '', ''],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheetData), sheetName);
  }

  // Sheet 8: Material Summary
  const matRows: (string | number)[][] = [
    ['BASELINE STRUCTURAL THUMB-RULE SUMMARY (IS 456)', '', '', '', ''],
    ['Material', 'Quantity', 'Unit', 'Equivalent', 'Est. Cost (₹)'],
    ['Cement', baselineStructural.cementBags, 'Bags (50kg)', `${baselineStructural.cementTons} MT`, baselineStructural.cementCost],
    ['Steel Rebar (TMT)', baselineStructural.steelKg, 'Kg', `${baselineStructural.steelTons} MT`, baselineStructural.steelCost],
    ['Sand (River/M-Sand)', baselineStructural.sandCuft, 'Cu Ft', `${baselineStructural.sandBrass} Brass`, baselineStructural.sandCost],
    ['Coarse Aggregate', baselineStructural.aggregateCuft, 'Cu Ft', `${baselineStructural.aggregateBrass} Brass`, baselineStructural.aggregateCost],
    ['Red Clay Bricks', baselineStructural.bricksCount, 'Pcs', `~${Math.round(baselineStructural.bricksCount / 1000)}k Pcs`, baselineStructural.bricksCost],
    ['Total Baseline Structural Material Budget', '', '', '', baselineStructural.totalEstimatedCost],
    [''],
    ['SCOPE-AWARE DETAILED BOQ MATERIAL TAKEOFF', '', '', '', ''],
    ['Category Group', 'Material', 'Quantity', 'Unit', 'Secondary / Notes'],
    ...expandedTakeoff.structural.map((m) => ['Structural', m.name, m.quantity, m.unit, m.secondaryLabel || '']),
    ...expandedTakeoff.masonry.map((m) => ['Masonry', m.name, m.quantity, m.unit, m.secondaryLabel || '']),
    ...expandedTakeoff.finishing.map((m) => ['Finishing', m.name, m.quantity, m.unit, m.secondaryLabel || '']),
    ...expandedTakeoff.plumbing.map((m) => ['Plumbing', m.name, m.quantity, m.unit, m.secondaryLabel || '']),
    ...expandedTakeoff.electrical.map((m) => ['Electrical', m.name, m.quantity, m.unit, m.secondaryLabel || '']),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(matRows), 'Material Summary');

  // Sheet 9: Rate Analysis
  const rateRows: (string | number)[][] = [
    ['Item Code', 'Item Name', 'Unit', 'Calc Qty', 'Wastage %', 'Material/Unit (₹)', 'Labour/Unit (₹)', 'Equipment/Unit (₹)', 'Transport/Unit (₹)', 'Direct Rate (₹)', 'Material Total (₹)', 'Labour Total (₹)', 'Equipment Total (₹)', 'Transport Total (₹)', 'Direct Amount (₹)'],
    ...activeItems.map((it) => [
      it.code,
      it.name,
      it.unit,
      it.calculatedQuantity,
      it.wastagePercent,
      it.effectiveMaterialRate,
      it.effectiveLabourRate,
      it.effectiveEquipmentRate,
      it.effectiveTransportRate,
      it.totalRate,
      it.materialAmount,
      it.labourAmount,
      it.equipmentAmount,
      it.transportAmount,
      it.totalAmount,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rateRows), 'Rate Analysis');

  // Sheet 10: Assumptions
  const assumptionsRows: (string | number)[][] = [
    ['PARAMETER / ASSUMPTION', 'CONFIGURED VALUE', 'NOTES / REFERENCE'],
    ['Region Reference Profile', regionProfile?.name || 'Custom', regionProfile?.source || 'User Defined'],
    ['Region Reference Last Updated', regionProfile?.lastUpdated || 'N/A', regionProfile?.notes || ''],
    ['Material / Labour / Equipment Multipliers', `${rateConfig.materialMultiplier} / ${rateConfig.labourMultiplier} / ${rateConfig.equipmentMultiplier}`, 'Applied uniformly to unit rate components'],
    ['Global Wastage Baseline (%)', rateConfig.wastagePercent, 'Applied once to material quantities; never double-applied'],
    ['Overhead / Contractor Profit / Contingency / GST (%)', `${rateConfig.overheadPercent}% / ${rateConfig.contractorProfitPercent}% / ${rateConfig.contingencyPercent}% / ${rateConfig.gstPercent}%`, 'Applied cleanly on project subtotal after direct costs'],
    ['Cement Consumption Thumb-Rule (Bags/SqFt)', parameters.cementBagsPerSqFt, 'Configurable by spec grade & building type'],
    ['Steel Consumption Thumb-Rule (Kg/SqFt)', parameters.steelKgPerSqFt, 'Preliminary only; structural design governs actual BBS'],
    ['Sand / Aggregate Thumb-Rule (Cft/SqFt)', `${parameters.sandCftPerSqFt} / ${parameters.aggregateCftPerSqFt}`, '1 Brass = 100 Cu Ft'],
    ['Brickwork Coefficient (Bricks/SqFt)', parameters.bricksPerSqFt, 'Standard 9" external + 4.5" internal partitions'],
    ['Rebar Weight Formula', 'W = (D² / 162.28) × L × N', 'IS 1786:2008 theoretical density 7,850 kg/m³'],
    ['Dry Volume Multipliers', 'Concrete: 1.54 | Mortar: 1.33 | Plaster: 1.60', 'IS 456 / IS 2212 standard shrinkage factors'],
    ['Engineering Verification Notice', 'Required for structural, foundation, HVAC, lift & fire items', 'Not a substitute for licensed structural design or certified QS'],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(assumptionsRows), 'Assumptions');

  XLSX.writeFile(wb, `${safeSlug(payload.projectName || payload.presetName)}_BOQ_${today}.xlsx`);
}

// -------------------------------------------------------------
// 2. Detailed PDF BOQ Report (.pdf)
// -------------------------------------------------------------
export function exportBOQToPDF(payload: BOQExportPayload): void {
  const { parameters, rateConfig, dashboard, baselineStructural, expandedTakeoff } = payload;
  const activeItems = getActiveItems(payload);
  const regionProfile = REGIONAL_RATE_PROFILES.find((r) => r.id === rateConfig.regionId);
  const today = new Date().toISOString().slice(0, 10);

  const categorySummaryRows = dashboard.byCategory
    .filter((c) => c.activeItemsCount > 0)
    .map((c) => ({
      code: c.categoryId,
      name: c.categoryName,
      items: String(c.activeItemsCount),
      mat: `₹${Math.round(c.materialCost).toLocaleString('en-IN')}`,
      lab: `₹${Math.round(c.labourCost).toLocaleString('en-IN')}`,
      direct: `₹${Math.round(c.directCost).toLocaleString('en-IN')}`,
      share: `${c.sharePct}%`,
    }));

  const boqItemRows = activeItems.map((it) => ({
    code: it.code,
    name: `${it.name}${it.requiresEngineeringVerification ? ' *' : ''}`,
    unit: it.unit,
    qty: it.calculatedQuantity.toLocaleString('en-IN', { maximumFractionDigits: 2 }),
    rate: `₹${it.totalRate.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
    amount: `₹${Math.round(it.totalAmount).toLocaleString('en-IN')}`,
  }));

  const allMaterialRows = [
    ...expandedTakeoff.structural,
    ...expandedTakeoff.masonry,
    ...expandedTakeoff.finishing,
    ...expandedTakeoff.plumbing,
    ...expandedTakeoff.electrical,
  ].map((m) => ({
    group: m.group.toUpperCase(),
    name: m.name,
    qty: `${m.quantity.toLocaleString('en-IN')} ${m.unit}`,
    notes: m.secondaryLabel || '—',
  }));

  downloadPdfReport({
    title: 'Construction Bill of Quantities (BOQ) & Cost Estimate',
    subtitle: 'Preliminary Quantity Takeoff & Rate Analysis (IS 1200 / IS 456 Reference)',
    category: 'civil',
    complianceBadge: 'PRELIMINARY ESTIMATE • IS 1200',
    referenceId: `TLQ-BOQ-${today.replace(/-/g, '')}`,
    theme: 'emerald',
    project: {
      projectName: payload.projectName || payload.presetName,
      location: regionProfile ? `${regionProfile.name}, ${regionProfile.state}` : 'India (Custom Rates)',
      date: today,
      notes: `Built-up Area: ${parameters.builtUpAreaSqFt.toLocaleString()} sq ft (${(parameters.builtUpAreaSqFt * 0.092903).toFixed(1)} sq m) | Floors: G+${Math.max(0, parameters.floors - 1)}${parameters.basementFloors > 0 ? ` + ${parameters.basementFloors}B` : ''}`,
    },
    parameters: [
      { label: 'Plot / Footprint Area', value: `${parameters.plotAreaSqFt.toLocaleString()} / ${parameters.footprintAreaSqFt.toLocaleString()} sq ft` },
      { label: 'Built-up Area', value: `${parameters.builtUpAreaSqFt.toLocaleString()} sq ft (${(parameters.builtUpAreaSqFt * 0.092903).toFixed(1)} sq m)` },
      { label: 'Configuration', value: `${parameters.buildingConfig.replace(/_/g, ' ')} (${parameters.floors}F, ${parameters.basementFloors}B)` },
      { label: 'Structural System', value: `${parameters.structuralSystem.replace(/_/g, ' ')} | ${parameters.foundationType.replace(/_/g, ' ')}` },
      { label: 'Concrete / Steel Grade', value: `${parameters.concreteGrade} / ${parameters.steelGrade}` },
      { label: 'Spec & Roof Type', value: `${SPEC_MULTIPLIERS[parameters.spec].label} | ${parameters.roofType.replace(/_/g, ' ')}` },
    ],
    kpis: [
      {
        label: 'Grand Total Estimate',
        value: `₹${Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')}`,
        subtext: `₹${dashboard.costPerSqFt.toLocaleString('en-IN')}/sq ft (₹${dashboard.costPerSqm.toLocaleString('en-IN')}/sq m)`,
        highlight: true,
      },
      {
        label: 'Direct Construction Cost',
        value: `₹${Math.round(dashboard.directConstructionCost).toLocaleString('en-IN')}`,
        subtext: 'Materials + Labour + Equip + Transport',
      },
      {
        label: 'Overhead, Profit & Cont.',
        value: `₹${Math.round(dashboard.overheadAmount + dashboard.contractorProfitAmount + dashboard.contingencyAmount).toLocaleString('en-IN')}`,
        subtext: `${rateConfig.overheadPercent}% OH + ${rateConfig.contractorProfitPercent}% Profit + ${rateConfig.contingencyPercent}% Cont.`,
      },
      {
        label: `GST (${rateConfig.gstPercent}%)`,
        value: `₹${Math.round(dashboard.gstAmount).toLocaleString('en-IN')}`,
        subtext: 'Applied on Pre-Tax Subtotal',
      },
    ],
    tables: [
      {
        title: 'Category-Wise Direct Cost Summary',
        badge: `${categorySummaryRows.length} ACTIVE CATEGORIES`,
        columns: [
          { header: 'Cat', dataKey: 'code', width: 14 },
          { header: 'Work Category', dataKey: 'name', width: 52 },
          { header: 'Items', dataKey: 'items', width: 14, align: 'right' },
          { header: 'Material', dataKey: 'mat', width: 32, align: 'right' },
          { header: 'Labour', dataKey: 'lab', width: 30, align: 'right' },
          { header: 'Direct Cost', dataKey: 'direct', width: 32, align: 'right' },
          { header: 'Share', dataKey: 'share', width: 14, align: 'right' },
        ],
        rows: categorySummaryRows,
        totalsRow: [
          { dataKey: 'name', value: 'TOTAL DIRECT CONSTRUCTION COST' },
          { dataKey: 'direct', value: `₹${Math.round(dashboard.directConstructionCost).toLocaleString('en-IN')}` },
        ],
      },
      {
        title: 'Detailed BOQ Line Items (* Requires Engineering Verification)',
        badge: `${boqItemRows.length} ITEMS`,
        columns: [
          { header: 'Code', dataKey: 'code', width: 18 },
          { header: 'Item Description', dataKey: 'name', width: 72 },
          { header: 'Unit', dataKey: 'unit', width: 18 },
          { header: 'Net Qty', dataKey: 'qty', width: 24, align: 'right' },
          { header: 'Direct Rate', dataKey: 'rate', width: 26, align: 'right' },
          { header: 'Amount', dataKey: 'amount', width: 30, align: 'right' },
        ],
        rows: boqItemRows,
        totalsRow: [
          { dataKey: 'name', value: 'GRAND TOTAL (INCL. OVERHEAD, PROFIT, CONT. & GST)' },
          { dataKey: 'amount', value: `₹${Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')}` },
        ],
      },
      ...(allMaterialRows.length > 0
        ? [
            {
              title: 'Scope-Aware Material Procurement Summary',
              badge: 'NO DOUBLE COUNTING',
              columns: [
                { header: 'Group', dataKey: 'group', width: 30 },
                { header: 'Material', dataKey: 'name', width: 76 },
                { header: 'Estimated Qty', dataKey: 'qty', width: 44, align: 'right' as const },
                { header: 'Equivalent / Info', dataKey: 'notes', width: 38, align: 'right' as const },
              ],
              rows: allMaterialRows,
            },
          ]
        : []),
    ],
    sections: [
      {
        title: 'Calculation Assumptions & Regional Reference',
        badge: 'TRANSPARENT BASIS',
        bullets: [
          `Quick Structural Thumb-Rule Index: Cement ${baselineStructural.cementBags} bags, Steel ${baselineStructural.steelKg} kg, Sand ${baselineStructural.sandCuft} cft, Aggregate ${baselineStructural.aggregateCuft} cft, Bricks ${baselineStructural.bricksCount} pcs (₹${baselineStructural.totalEstimatedCost.toLocaleString('en-IN')}).`,
          `Rate Basis: ${regionProfile?.source || 'Custom'} (Ref updated: ${regionProfile?.lastUpdated || 'User Defined'}).`,
          `Concrete Dry Factor = 1.54 (IS 456); Masonry Mortar Dry Factor = 1.33 (IS 2212); Plaster Dry Factor = 1.60; Rebar Weight = D² / 162.28 kg/m (IS 1786).`,
          `Wastage is applied once on material procurement quantities; Overhead (${rateConfig.overheadPercent}%), Profit (${rateConfig.contractorProfitPercent}%), Contingency (${rateConfig.contingencyPercent}%), and GST (${rateConfig.gstPercent}%) are added cleanly at project summary level without double counting.`,
        ],
      },
    ],
    disclaimers: [
      'PRELIMINARY ESTIMATE ONLY: This report is generated from configurable engineering thumb-rules and indicative regional rates. It is NOT a certified structural design or a licensed quantity surveyor tender document.',
      'All structural member sizes, foundation depth/type (subject to geotechnical SBC report), reinforcement ratios, HVAC tonnage, and fire-fighting compliance must be verified by licensed civil/MEP engineers prior to procurement or construction.',
    ],
    includeSignoff: true,
    fileName: `${safeSlug(payload.projectName || payload.presetName)}_BOQ_${today}.pdf`,
  });
}

// -------------------------------------------------------------
// 3. CSV Export (.csv)
// -------------------------------------------------------------
function csvEscape(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportBOQToCSV(payload: BOQExportPayload): void {
  const activeItems = getActiveItems(payload);
  const headers = [
    'Code',
    'Category',
    'Item',
    'Specification',
    'Unit',
    'Length',
    'Width',
    'Height',
    'Count',
    'Deduction',
    'Calculated Qty',
    'Wastage %',
    'Procurement Qty',
    'Material Rate (INR)',
    'Labour Rate (INR)',
    'Equipment Rate (INR)',
    'Transport Rate (INR)',
    'Total Direct Rate (INR)',
    'Total Direct Amount (INR)',
    'Formula',
    'IS 1200 Ref',
  ];

  const rows = activeItems.map((it) => {
    const cat = BOQ_CATEGORIES.find((c) => c.id === it.categoryId)?.name || it.categoryId;
    return [
      it.code,
      cat,
      it.name,
      it.specification,
      it.unit,
      it.length,
      it.width,
      it.height,
      it.count,
      it.deduction,
      it.calculatedQuantity,
      it.wastagePercent,
      it.procurementQuantity,
      it.effectiveMaterialRate,
      it.effectiveLabourRate,
      it.effectiveEquipmentRate,
      it.effectiveTransportRate,
      it.totalRate,
      it.totalAmount,
      it.formulaExpression,
      it.is1200Ref,
    ].map(csvEscape).join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug(payload.projectName || payload.presetName)}_BOQ.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// -------------------------------------------------------------
// 4. JSON Backup Export (.json)
// -------------------------------------------------------------
export function exportBOQToJSON(payload: BOQExportPayload): void {
  const backup = {
    schemaVersion: 'toolique-boq-v2',
    exportedAt: new Date().toISOString(),
    projectName: payload.projectName,
    presetName: payload.presetName,
    parameters: payload.parameters,
    rateConfig: payload.rateConfig,
    prices: payload.prices,
    enabledCategoryIds: payload.enabledCategoryIds,
    items: payload.items,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug(payload.projectName || payload.presetName)}_BOQ_Backup.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// -------------------------------------------------------------
// 5. Detailed Clipboard Text & Share Summary
// -------------------------------------------------------------
export function buildDetailedBOQText(payload: BOQExportPayload): string {
  const { parameters, baselineStructural, dashboard, rateConfig } = payload;
  const activeCats = dashboard.byCategory.filter((c) => c.activeItemsCount > 0);
  const lines = [
    `COMPLETE BILL OF QUANTITIES (BOQ) ESTIMATE • TOOLIQUE`,
    `==========================================================`,
    `Project / Preset : ${payload.projectName || payload.presetName}`,
    `Built-up Area    : ${parameters.builtUpAreaSqFt.toLocaleString()} Sq Ft (${(parameters.builtUpAreaSqFt * 0.092903).toFixed(1)} Sq M)`,
    `Configuration    : ${parameters.floors} Above-Ground + ${parameters.basementFloors} Basement | ${parameters.concreteGrade} / ${parameters.steelGrade}`,
    `Specification    : ${SPEC_MULTIPLIERS[parameters.spec].label}`,
    `----------------------------------------------------------`,
    `STRUCTURAL MATERIAL THUMB-RULE TAKEOFF:`,
    `• Cement          : ${baselineStructural.cementBags.toLocaleString()} Bags (${baselineStructural.cementTons} MT) — ₹${baselineStructural.cementCost.toLocaleString('en-IN')}`,
    `• Steel Rebar     : ${baselineStructural.steelKg.toLocaleString()} Kg (${baselineStructural.steelTons} MT) — ₹${baselineStructural.steelCost.toLocaleString('en-IN')}`,
    `• Sand            : ${baselineStructural.sandCuft.toLocaleString()} Cu Ft (${baselineStructural.sandBrass} Brass) — ₹${baselineStructural.sandCost.toLocaleString('en-IN')}`,
    `• Coarse Aggregate: ${baselineStructural.aggregateCuft.toLocaleString()} Cu Ft (${baselineStructural.aggregateBrass} Brass) — ₹${baselineStructural.aggregateCost.toLocaleString('en-IN')}`,
    `• Red Clay Bricks : ${baselineStructural.bricksCount.toLocaleString()} Pcs — ₹${baselineStructural.bricksCost.toLocaleString('en-IN')}`,
    `  Raw Structural Budget: ₹${baselineStructural.totalEstimatedCost.toLocaleString('en-IN')}`,
    `----------------------------------------------------------`,
    `CATEGORY-WISE DIRECT COST BREAKDOWN (${activeCats.length} Categories):`,
    ...activeCats.map(
      (c) => `• [${c.categoryId}] ${c.categoryName.padEnd(25)} : ₹${Math.round(c.directCost).toLocaleString('en-IN')} (${c.sharePct}%)`
    ),
    `----------------------------------------------------------`,
    `Direct Construction Cost : ₹${Math.round(dashboard.directConstructionCost).toLocaleString('en-IN')}`,
    `Overhead (${rateConfig.overheadPercent}%)           : ₹${Math.round(dashboard.overheadAmount).toLocaleString('en-IN')}`,
    `Contractor Profit (${rateConfig.contractorProfitPercent}%) : ₹${Math.round(dashboard.contractorProfitAmount).toLocaleString('en-IN')}`,
    `Contingency (${rateConfig.contingencyPercent}%)        : ₹${Math.round(dashboard.contingencyAmount).toLocaleString('en-IN')}`,
    `GST (${rateConfig.gstPercent}%)               : ₹${Math.round(dashboard.gstAmount).toLocaleString('en-IN')}`,
    `GRAND TOTAL ESTIMATE     : ₹${Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')}`,
    `Unit Cost Index          : ₹${dashboard.costPerSqFt.toLocaleString('en-IN')}/sq ft | ₹${dashboard.costPerSqm.toLocaleString('en-IN')}/sq m`,
    `----------------------------------------------------------`,
    `Note: Preliminary estimate based on configurable assumptions. Verify structurally before execution.`,
    `https://www.toolique.in/civil/boq-calculator`,
  ];
  return lines.join('\n');
}
