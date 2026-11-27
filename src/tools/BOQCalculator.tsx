import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import {
  getStoredRates,
  saveStoredRates,
  DEFAULT_CIVIL_RATES,
  type CivilRateKey,
} from '../data/civilRatesData';
import {
  PROJECT_PRESETS,
  SPEC_MULTIPLIERS,
  createParametersFromPreset,
  type ProjectPreset,
  type SpecGrade,
  type StructureParameters,
} from '../data/boqPresets';
import {
  DEFAULT_GLOBAL_RATE_CONFIG,
  REGIONAL_RATE_PROFILES,
  type GlobalRateConfig,
  type RegionalCityId,
} from '../data/boqRegionalRates';
import { BOQ_CATEGORIES, type MeasurementUnit } from '../data/boqCatalog';
import {
  computeBaselineStructuralTakeoff,
  computeExpandedMaterialTakeoff,
  computeLineItemMetrics,
  computeProjectCostDashboard,
  generateInitialBOQItems,
  type BOQLineItem,
} from '../utils/boqCalculationEngine';
import {
  buildDetailedBOQText,
  exportBOQToCSV,
  exportBOQToExcel,
  exportBOQToJSON,
  exportBOQToPDF,
  type BOQExportPayload,
} from '../utils/boqExports';
import MaterialTrendGraph from '../components/MaterialTrendGraph';
import PresetLibraryBar from '../components/boq/PresetLibraryBar';
import StructureParametersCard from '../components/boq/StructureParametersCard';
import ItemizedTakeoffCard from '../components/boq/ItemizedTakeoffCard';
import CompleteBOQSection from '../components/boq/CompleteBOQSection';
import CostDashboardPanel from '../components/boq/CostDashboardPanel';
import BOQReferenceAndAuditSection from '../components/boq/BOQReferenceAndAuditSection';

const DEFAULT_PRESET =
  PROJECT_PRESETS.find((p) => p.id === '2bhk') || PROJECT_PRESETS[0];

export default function BOQCalculator() {
  const [activePresetId, setActivePresetId] = useState<string>(DEFAULT_PRESET.id);
  const [projectName, setProjectName] = useState<string>(DEFAULT_PRESET.name);
  const [unit, setUnit] = useState<'sqft' | 'sqm'>('sqft');
  const [parameters, setParameters] = useState<StructureParameters>(() =>
    createParametersFromPreset(DEFAULT_PRESET)
  );
  const [enabledCategoryIds, setEnabledCategoryIds] = useState<string[]>(
    DEFAULT_PRESET.defaultCategories
  );
  const [prices, setPrices] = useState(getStoredRates());
  const [rateConfig, setRateConfig] = useState<GlobalRateConfig>(
    DEFAULT_GLOBAL_RATE_CONFIG
  );
  const [boqItems, setBoqItems] = useState<BOQLineItem[]>(() =>
    generateInitialBOQItems(
      createParametersFromPreset(DEFAULT_PRESET),
      DEFAULT_GLOBAL_RATE_CONFIG,
      DEFAULT_PRESET.defaultCategories,
      getStoredRates()
    )
  );

  const [copied, setCopied] = useState<boolean>(false);
  const [copiedDetailed, setCopiedDetailed] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string>('');

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(''), 3000);
  };

  // Listen for storage events to sync commodity rates across calculators in real-time
  useEffect(() => {
    const handleStorage = () => {
      setPrices(getStoredRates());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Recalculate all BOQ line items whenever rateConfig changes
  const recomputeItemsWithRateConfig = (
    currentItems: BOQLineItem[],
    nextRateConfig: GlobalRateConfig
  ) => currentItems.map((it) => computeLineItemMetrics(it, nextRateConfig));

  // Baseline structural takeoff (100% compatible with existing calculator)
  const materials = useMemo(
    () =>
      computeBaselineStructuralTakeoff(
        parameters.builtUpAreaSqFt,
        parameters,
        prices
      ),
    [parameters, prices]
  );

  // Scope-aware expanded material takeoff (no double counting)
  const expandedTakeoff = useMemo(
    () => computeExpandedMaterialTakeoff(boqItems, enabledCategoryIds, prices),
    [boqItems, enabledCategoryIds, prices]
  );

  // Project Cost Dashboard (direct cost + markups + GST reconciliation)
  const dashboard = useMemo(
    () =>
      computeProjectCostDashboard(
        boqItems,
        enabledCategoryIds,
        rateConfig,
        parameters.builtUpAreaSqFt
      ),
    [boqItems, enabledCategoryIds, rateConfig, parameters.builtUpAreaSqFt]
  );

  const applyPreset = (preset: ProjectPreset) => {
    const nextParams = createParametersFromPreset(preset);
    setActivePresetId(preset.id);
    setProjectName(preset.name);
    setUnit('sqft');
    setParameters(nextParams);
    setEnabledCategoryIds(preset.defaultCategories);
    setBoqItems(
      generateInitialBOQItems(
        nextParams,
        rateConfig,
        preset.defaultCategories,
        prices
      )
    );
  };

  const handleUpdateParameters = (patch: Partial<StructureParameters>) => {
    setActivePresetId('');
    const nextParams: StructureParameters = { ...parameters, ...patch };
    setParameters(nextParams);
    // Regenerate catalog-driven parametric dimensions while preserving custom items
    const customItems = boqItems.filter((it) => it.isCustom);
    const regenerated = generateInitialBOQItems(
      nextParams,
      rateConfig,
      enabledCategoryIds,
      prices
    );
    setBoqItems([...regenerated, ...customItems]);
  };

  const handleSpecChange = (spec: SpecGrade) => {
    const specDefaults = SPEC_MULTIPLIERS[spec];
    handleUpdateParameters({
      spec,
      concreteGrade: specDefaults.defaultConcreteGrade,
      steelGrade: specDefaults.defaultSteelGrade,
      cementBagsPerSqFt: specDefaults.cementBagsPerSqFt,
      sandCftPerSqFt: specDefaults.sandCftPerSqFt,
      aggregateCftPerSqFt: specDefaults.aggregateCftPerSqFt,
      steelKgPerSqFt: specDefaults.steelKgPerSqFt,
      bricksPerSqFt: specDefaults.bricksPerSqFt,
    });
  };

  const handlePriceChange = (key: CivilRateKey, val: number) => {
    const updatedPrices = { ...prices, [key]: val };
    setPrices(updatedPrices);
    saveStoredRates({ [key]: val });
  };

  const handleRegionChange = (regionId: RegionalCityId) => {
    const profile =
      REGIONAL_RATE_PROFILES.find((r) => r.id === regionId) ||
      REGIONAL_RATE_PROFILES[0];
    const nextRateConfig: GlobalRateConfig = {
      ...rateConfig,
      regionId,
      materialMultiplier: profile.materialIndex,
      labourMultiplier: profile.labourIndex,
      equipmentMultiplier: profile.equipmentIndex,
    };
    setRateConfig(nextRateConfig);
    if (regionId !== 'custom') {
      const updatedPrices = { ...prices, ...profile.referenceRates };
      setPrices(updatedPrices);
      saveStoredRates(profile.referenceRates);
    }
    setBoqItems((prev) => recomputeItemsWithRateConfig(prev, nextRateConfig));
  };

  const handleRateConfigChange = (patch: Partial<GlobalRateConfig>) => {
    const nextRateConfig = { ...rateConfig, ...patch };
    setRateConfig(nextRateConfig);
    setBoqItems((prev) =>
      prev.map((it) =>
        computeLineItemMetrics(
          {
            ...it,
            ...(patch.wastagePercent !== undefined && !it.isCustom
              ? { wastagePercent: patch.wastagePercent }
              : {}),
          },
          nextRateConfig
        )
      )
    );
  };

  const handleToggleCategory = (catId: string) => {
    setEnabledCategoryIds((prev) => {
      const exists = prev.includes(catId);
      const next = exists ? prev.filter((id) => id !== catId) : [...prev, catId];
      // When enabling a category, ensure its default items are included if none are checked
      if (!exists) {
        setBoqItems((items) =>
          items.map((it) =>
            it.categoryId === catId ? { ...it, included: true } : it
          )
        );
      }
      return next;
    });
  };

  const handleEnableAllCategories = () => {
    setEnabledCategoryIds(BOQ_CATEGORIES.map((c) => c.id));
  };

  const handleUpdateBOQItem = (itemId: string, patch: Partial<BOQLineItem>) => {
    setBoqItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        return computeLineItemMetrics({ ...it, ...patch }, rateConfig);
      })
    );
  };

  const handleAddCustomItem = (
    categoryId: string,
    name: string,
    itemUnit: MeasurementUnit
  ) => {
    const customId = `custom_${Date.now()}`;
    const catItemsCount =
      boqItems.filter((it) => it.categoryId === categoryId).length + 1;
    const code = `${categoryId}.${String(catItemsCount).padStart(2, '0')}C`;
    const newItem = computeLineItemMetrics(
      {
        id: customId,
        code,
        categoryId,
        name,
        description: name,
        specification: 'Custom user-defined BOQ line item',
        unit: itemUnit,
        formulaMode:
          itemUnit === 'Cum' || itemUnit === 'Cft'
            ? 'volume'
            : itemUnit === 'Sqm' || itemUnit === 'Sqft'
            ? 'area'
            : itemUnit === 'Rmt'
            ? 'length'
            : itemUnit === 'Kg' || itemUnit === 'MT'
            ? 'steel_bar'
            : 'count',
        length: 10,
        width: itemUnit === 'Cum' || itemUnit === 'Sqm' ? 5 : 1,
        height: itemUnit === 'Cum' ? 0.15 : 0,
        count: 1,
        deduction: 0,
        barDiameterMm: 12,
        included: true,
        isCustom: true,
        materialRate: 500,
        labourRate: 150,
        equipmentRate: 25,
        transportRate: 20,
        wastagePercent: rateConfig.wastagePercent,
        is1200Ref: 'Custom Item',
        requiresEngineeringVerification: false,
        materialBinding: 'none',
      },
      rateConfig
    );
    if (!enabledCategoryIds.includes(categoryId)) {
      setEnabledCategoryIds((prev) => [...prev, categoryId]);
    }
    setBoqItems((prev) => [...prev, newItem]);
  };

  const handleDeleteCustomItem = (itemId: string) => {
    setBoqItems((prev) => prev.filter((it) => it.id !== itemId));
  };

  const handleReset = () => {
    const defParams = createParametersFromPreset(DEFAULT_PRESET);
    setActivePresetId(DEFAULT_PRESET.id);
    setProjectName(DEFAULT_PRESET.name);
    setUnit('sqft');
    setParameters(defParams);
    setEnabledCategoryIds(DEFAULT_PRESET.defaultCategories);
    setRateConfig(DEFAULT_GLOBAL_RATE_CONFIG);
    setPrices(DEFAULT_CIVIL_RATES);
    saveStoredRates(DEFAULT_CIVIL_RATES);
    setBoqItems(
      generateInitialBOQItems(
        defParams,
        DEFAULT_GLOBAL_RATE_CONFIG,
        DEFAULT_PRESET.defaultCategories,
        DEFAULT_CIVIL_RATES
      )
    );
  };

  const exportPayload: BOQExportPayload = {
    projectName,
    presetName:
      PROJECT_PRESETS.find((p) => p.id === activePresetId)?.name || 'Custom Project',
    parameters,
    rateConfig,
    prices,
    enabledCategoryIds,
    items: boqItems,
    baselineStructural: materials,
    expandedTakeoff,
    dashboard,
  };

  // Existing Copy BOQ handler (Preserved)
  const copyReport = () => {
    const floorDisplay =
      unit === 'sqm'
        ? Math.round(parameters.footprintAreaSqFt / 10.7639)
        : parameters.footprintAreaSqFt;
    const text = `Bill of Quantities (BOQ) Takeoff Estimate • Toolique
--------------------------------------------------
Floor Area     : ${floorDisplay.toLocaleString()} ${unit === 'sqm' ? 'Sq M' : 'Sq Ft'} (${parameters.floors} Floor/s)
Total Built-up : ${parameters.builtUpAreaSqFt.toLocaleString()} Sq Ft
Specification  : ${SPEC_MULTIPLIERS[parameters.spec].label}
--------------------------------------------------
1. Cement      : ${materials.cementBags.toLocaleString()} Bags (${materials.cementTons} Tons)
   Rate        : ₹${prices.cement}/bag  |  Cost: ₹${materials.cementCost.toLocaleString('en-IN')} (${materials.cementPct}%)

2. Steel Rebar : ${materials.steelKg.toLocaleString()} Kg (${materials.steelTons} Metric Tons)
   Rate        : ₹${prices.steel}/kg   |  Cost: ₹${materials.steelCost.toLocaleString('en-IN')} (${materials.steelPct}%)

3. Sand (River/M): ${materials.sandCuft.toLocaleString()} Cu Ft (${materials.sandBrass} Brass)
   Rate        : ₹${prices.sand}/cu ft |  Cost: ₹${materials.sandCost.toLocaleString('en-IN')} (${materials.sandPct}%)

4. Coarse Aggr.: ${materials.aggregateCuft.toLocaleString()} Cu Ft (${materials.aggregateBrass} Brass)
   Rate        : ₹${prices.aggregate}/cu ft |  Cost: ₹${materials.aggregateCost.toLocaleString('en-IN')} (${materials.aggregatePct}%)

5. Red Bricks  : ${materials.bricksCount.toLocaleString()} Pcs (~${Math.round(materials.bricksCount / 1000)}k Pcs)
   Rate        : ₹${prices.bricks}/piece |  Cost: ₹${materials.bricksCost.toLocaleString('en-IN')} (${materials.bricksPct}%)
--------------------------------------------------
TOTAL MATERIAL COST : ₹${materials.totalEstimatedCost.toLocaleString('en-IN')}
Rate per Sq Ft     : ₹${materials.costPerSqFt}/sq ft
Complete Project Est.: ₹${Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')} (₹${dashboard.costPerSqFt}/sq ft)
--------------------------------------------------
Generated via Toolique BOQ Calculator (100% In-Browser & Private)
https://www.toolique.in/civil/boq-calculator`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Existing WhatsApp Share handler (Preserved)
  const shareWhatsApp = () => {
    const text =
      `*Bill of Quantities (BOQ) Estimate - Toolique*%0A` +
      `Built-up Area: ${parameters.builtUpAreaSqFt.toLocaleString()} sq ft (${parameters.floors} Floor/s)%0A` +
      `--------------------------------%0A` +
      `• *Cement:* ${materials.cementBags.toLocaleString()} Bags (₹${materials.cementCost.toLocaleString('en-IN')})%0A` +
      `• *Steel:* ${materials.steelKg.toLocaleString()} Kg (₹${materials.steelCost.toLocaleString('en-IN')})%0A` +
      `• *Sand:* ${materials.sandCuft.toLocaleString()} Cu Ft (₹${materials.sandCost.toLocaleString('en-IN')})%0A` +
      `• *Aggregate:* ${materials.aggregateCuft.toLocaleString()} Cu Ft (₹${materials.aggregateCost.toLocaleString('en-IN')})%0A` +
      `• *Bricks:* ${materials.bricksCount.toLocaleString()} Pcs (₹${materials.bricksCost.toLocaleString('en-IN')})%0A` +
      `--------------------------------%0A` +
      `*Total Structural Material Cost: ₹${materials.totalEstimatedCost.toLocaleString('en-IN')}* (₹${materials.costPerSqFt}/sq ft)%0A` +
      `*Complete BOQ Estimate: ₹${Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')}* (₹${dashboard.costPerSqFt}/sq ft)%0A` +
      `Calculated on https://www.toolique.in/civil/boq-calculator`;
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleCopyDetailed = () => {
    navigator.clipboard.writeText(buildDetailedBOQText(exportPayload));
    setCopiedDetailed(true);
    setTimeout(() => setCopiedDetailed(false), 2000);
  };

  const handleShareProjectSummary = async () => {
    const summaryText = buildDetailedBOQText(exportPayload);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${projectName} — BOQ Estimate`,
          text: summaryText,
          url: 'https://www.toolique.in/civil/boq-calculator',
        });
        return;
      } catch {
        // User cancelled or share unsupported, fall back to clipboard
      }
    }
    navigator.clipboard.writeText(summaryText);
    showNotice('Detailed project summary copied to clipboard!');
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (parsed?.parameters && Array.isArray(parsed?.items)) {
          const nextRateCfg = parsed.rateConfig || DEFAULT_GLOBAL_RATE_CONFIG;
          setProjectName(parsed.projectName || 'Imported BOQ Project');
          setActivePresetId('');
          setParameters(parsed.parameters);
          setRateConfig(nextRateCfg);
          if (parsed.prices) {
            setPrices(parsed.prices);
            saveStoredRates(parsed.prices);
          }
          if (Array.isArray(parsed.enabledCategoryIds)) {
            setEnabledCategoryIds(parsed.enabledCategoryIds);
          }
          setBoqItems(
            parsed.items.map((it: BOQLineItem) =>
              computeLineItemMetrics(it, nextRateCfg)
            )
          );
          showNotice('BOQ project backup restored!');
        } else {
          showNotice('Invalid BOQ JSON backup file.');
        }
      } catch {
        showNotice('Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-left animate-fadeIn">
      {statusNotice && (
        <div className="p-3 rounded-2xl bg-teal-600 text-white text-xs font-bold text-center shadow-sm">
          {statusNotice}
        </div>
      )}

      {/* TOP: Categorized Quick Project Presets */}
      <PresetLibraryBar
        activePresetId={activePresetId}
        onSelectPreset={applyPreset}
      />

      {/* MAIN 2-COLUMN CALCULATOR GRID (Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Structure Parameters, Building Specifications, Rate Customization */}
        <div className="lg:col-span-6">
          <StructureParametersCard
            parameters={parameters}
            unit={unit}
            prices={prices}
            rateConfig={rateConfig}
            projectName={projectName}
            onProjectNameChange={setProjectName}
            onUnitChange={setUnit}
            onUpdateParameters={handleUpdateParameters}
            onSpecChange={handleSpecChange}
            onPriceChange={handlePriceChange}
            onRegionChange={handleRegionChange}
            onRateConfigChange={handleRateConfigChange}
            onReset={handleReset}
          />
        </div>

        {/* RIGHT COLUMN: Itemized Material Takeoff, Cost Summary & Exports */}
        <div className="lg:col-span-6 space-y-5">
          <ItemizedTakeoffCard
            builtUpAreaSqFt={parameters.builtUpAreaSqFt}
            floors={parameters.floors}
            prices={prices}
            materials={materials}
            expandedTakeoff={expandedTakeoff}
            dashboard={dashboard}
            copied={copied}
            copiedDetailed={copiedDetailed}
            onCopyBasic={copyReport}
            onShareWhatsApp={shareWhatsApp}
            onExportExcel={() => {
              exportBOQToExcel(exportPayload);
              showNotice('10-Sheet Excel BOQ downloaded!');
            }}
            onExportPDF={() => {
              exportBOQToPDF(exportPayload);
              showNotice('Detailed PDF BOQ Report downloaded!');
            }}
            onExportCSV={() => {
              exportBOQToCSV(exportPayload);
              showNotice('CSV BOQ downloaded!');
            }}
            onCopyDetailed={handleCopyDetailed}
            onShareProjectSummary={handleShareProjectSummary}
            onExportJSON={() => {
              exportBOQToJSON(exportPayload);
              showNotice('JSON Backup downloaded!');
            }}
            onImportJSON={handleImportJSON}
          />

          {/* Promotion / Switch to Advanced BOQ Tool (Preserved) */}
          <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-white">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Need Line-by-Line Contractor Tender BOQ?</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                Calculate multi-floor room schedules, plastering, tiling, painting, CPWD DSR rates, and export to Excel/PDF.
              </p>
            </div>

            <Link
              to="/civil/advanced-boq-calculator-india"
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white transition shrink-0 inline-flex items-center gap-1"
            >
              <span>Advanced BOQ</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* BELOW: Complete Construction BOQ (20 Categories & Measurement Sheets) */}
      <CompleteBOQSection
        items={boqItems}
        enabledCategoryIds={enabledCategoryIds}
        onToggleCategory={handleToggleCategory}
        onEnableAllCategories={handleEnableAllCategories}
        onUpdateItem={handleUpdateBOQItem}
        onAddCustomItem={handleAddCustomItem}
        onDeleteCustomItem={handleDeleteCustomItem}
      />

      {/* Project Cost Dashboard & Category Distribution Chart */}
      <CostDashboardPanel
        dashboard={dashboard}
        rateConfig={rateConfig}
        builtUpAreaSqFt={parameters.builtUpAreaSqFt}
      />

      {/* Calculation Methodology, IS 1200 Standards & Engineering Disclaimers */}
      <BOQReferenceAndAuditSection
        parameters={parameters}
        rateConfig={rateConfig}
      />

      {/* Historical Price Trend Graph (Preserved) */}
      <MaterialTrendGraph
        allowedMaterials={['cement', 'steel', 'sand', 'aggregate', 'bricks']}
      />
    </div>
  );
}
