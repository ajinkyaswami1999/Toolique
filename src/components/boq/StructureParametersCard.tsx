import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Info,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  SPEC_MULTIPLIERS,
  type BuildingConfiguration,
  type ConcreteGrade,
  type FoundationType,
  type RoofType,
  type SpecGrade,
  type SteelGrade,
  type StructureParameters,
  type StructuralSystem,
} from '../../data/boqPresets';
import {
  REGIONAL_RATE_PROFILES,
  type GlobalRateConfig,
  type RegionalCityId,
} from '../../data/boqRegionalRates';
import type { CivilRateKey } from '../../data/civilRatesData';

interface StructureParametersCardProps {
  parameters: StructureParameters;
  unit: 'sqft' | 'sqm';
  prices: Record<CivilRateKey, number>;
  rateConfig: GlobalRateConfig;
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onUnitChange: (unit: 'sqft' | 'sqm') => void;
  onUpdateParameters: (patch: Partial<StructureParameters>) => void;
  onSpecChange: (spec: SpecGrade) => void;
  onPriceChange: (key: CivilRateKey, val: number) => void;
  onRegionChange: (regionId: RegionalCityId) => void;
  onRateConfigChange: (patch: Partial<GlobalRateConfig>) => void;
  onReset: () => void;
}

export default function StructureParametersCard({
  parameters,
  unit,
  prices,
  rateConfig,
  projectName,
  onProjectNameChange,
  onUnitChange,
  onUpdateParameters,
  onSpecChange,
  onPriceChange,
  onRegionChange,
  onRateConfigChange,
  onReset,
}: StructureParametersCardProps) {
  const [showAdvancedParams, setShowAdvancedParams] = useState(false);
  const [showRateEditor, setShowRateEditor] = useState(false);
  const [showConsumptionEditor, setShowConsumptionEditor] = useState(false);

  const displayFootprint =
    unit === 'sqm'
      ? Math.round(parameters.footprintAreaSqFt / 10.7639)
      : parameters.footprintAreaSqFt;

  const activeRegion =
    REGIONAL_RATE_PROFILES.find((r) => r.id === rateConfig.regionId) ||
    REGIONAL_RATE_PROFILES[0];

  const handleFootprintInput = (rawVal: number) => {
    const clean = Math.max(0, rawVal || 0);
    const sqft = unit === 'sqm' ? Math.round(clean * 10.7639) : clean;
    onUpdateParameters({
      footprintAreaSqFt: sqft,
      ...(parameters.builtUpAreaManualOverride
        ? {}
        : { builtUpAreaSqFt: sqft * Math.max(1, parameters.floors + parameters.basementFloors) }),
    });
  };

  const handleFloorsInput = (newFloors: number) => {
    const clean = Math.max(1, Math.min(50, newFloors || 1));
    onUpdateParameters({
      floors: clean,
      ...(parameters.builtUpAreaManualOverride
        ? {}
        : { builtUpAreaSqFt: parameters.footprintAreaSqFt * (clean + parameters.basementFloors) }),
    });
  };

  const handleBasementInput = (newBasements: number) => {
    const clean = Math.max(0, Math.min(5, newBasements || 0));
    onUpdateParameters({
      basementFloors: clean,
      ...(parameters.builtUpAreaManualOverride
        ? {}
        : { builtUpAreaSqFt: parameters.footprintAreaSqFt * (parameters.floors + clean) }),
    });
  };

  return (
    <div className="space-y-5">
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-5">
        <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-zinc-900 dark:text-white text-sm">
              Structure Parameters
            </h3>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
            title="Reset to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Floor / Plot Footprint Area Input with Unit Toggle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Building Footprint / Floor Area
            </label>
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg text-xs font-bold">
              <button
                type="button"
                onClick={() => onUnitChange('sqft')}
                className={`px-2 py-0.5 rounded-md transition ${
                  unit === 'sqft'
                    ? 'bg-white dark:bg-zinc-900 shadow-2xs text-teal-600 dark:text-teal-400 font-extrabold'
                    : 'text-zinc-500'
                }`}
              >
                Sq Ft
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('sqm')}
                className={`px-2 py-0.5 rounded-md transition ${
                  unit === 'sqm'
                    ? 'bg-white dark:bg-zinc-900 shadow-2xs text-teal-600 dark:text-teal-400 font-extrabold'
                    : 'text-zinc-500'
                }`}
              >
                Sq M
              </button>
            </div>
          </div>

          <div className="relative">
            <input
              type="number"
              min="50"
              max="500000"
              step="10"
              value={displayFootprint || ''}
              onChange={(e) => handleFootprintInput(parseInt(e.target.value, 10))}
              className="saas-input font-bold text-base sm:text-lg pl-3 pr-16"
              placeholder="e.g. 1200"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
              {unit === 'sqft' ? 'sq ft' : 'sq m'}
            </span>
          </div>

          {unit === 'sqm' && (
            <p className="text-[11px] text-zinc-400">
              ≈ {parameters.footprintAreaSqFt.toLocaleString()} sq ft per floor
            </p>
          )}
        </div>

        {/* Number of Floors (G + N) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Number of Floors (G + N)
            </label>
            <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
              Built-up: {parameters.builtUpAreaSqFt.toLocaleString()} sq ft
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {[1, 2, 3, 4, 5].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => handleFloorsInput(f)}
                className={`py-2 rounded-xl text-xs font-bold transition border text-center ${
                  parameters.floors === f
                    ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300'
                }`}
              >
                {f === 1 ? 'G only' : `G+${f - 1}`}
              </button>
            ))}
            <input
              type="number"
              min="1"
              max="50"
              value={parameters.floors}
              onChange={(e) => handleFloorsInput(parseInt(e.target.value, 10))}
              title="Custom number of floors"
              className="saas-input py-1.5 px-2 text-xs font-bold text-center font-mono"
            />
          </div>
        </div>

        {/* Construction Specification Tier */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
            <span>Structure Specification Grade</span>
            <span className="text-[10px] text-zinc-400 font-normal">IS 456 / IS 1200 norms</span>
          </label>

          <div className="grid grid-cols-3 gap-1.5">
            {(['economic', 'standard', 'heavy'] as const).map((sKey) => {
              const s = SPEC_MULTIPLIERS[sKey];
              const isSel = parameters.spec === sKey;
              return (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => onSpecChange(sKey)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    isSel
                      ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-500 text-zinc-900 dark:text-white shadow-2xs'
                      : 'bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300'
                  }`}
                >
                  <div className="text-xs font-bold capitalize">{sKey}</div>
                  <div className="text-[10px] text-zinc-400 mt-0.5 truncate">{s.badge}</div>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-zinc-400 leading-snug">
            {SPEC_MULTIPLIERS[parameters.spec].description}
          </p>
        </div>

        {/* Progressive Disclosure 1: Building & Structural Specifications */}
        <div className="border-t border-zinc-100 dark:border-zinc-800 pt-3.5">
          <button
            type="button"
            onClick={() => setShowAdvancedParams(!showAdvancedParams)}
            className="w-full flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-teal-600 dark:hover:text-teal-400 transition"
          >
            <span>Building &amp; Structural Specifications ({parameters.concreteGrade} / {parameters.steelGrade})</span>
            {showAdvancedParams ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showAdvancedParams && (
            <div className="mt-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 space-y-3 animate-fadeIn">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Project Title / Reference</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => onProjectNameChange(e.target.value)}
                  className="saas-input py-1.5 px-2.5 text-xs font-semibold"
                  placeholder="e.g. Sharma Residence G+1"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Plot Area (sq ft)</label>
                  <input
                    type="number"
                    min="100"
                    value={parameters.plotAreaSqFt}
                    onChange={(e) => onUpdateParameters({ plotAreaSqFt: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Built-up Area (sq ft)</label>
                  <input
                    type="number"
                    min="50"
                    value={parameters.builtUpAreaSqFt}
                    onChange={(e) =>
                      onUpdateParameters({
                        builtUpAreaSqFt: Math.max(0, parseInt(e.target.value, 10) || 0),
                        builtUpAreaManualOverride: true,
                      })
                    }
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Basement Floors</label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={parameters.basementFloors}
                    onChange={(e) => handleBasementInput(parseInt(e.target.value, 10))}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Floor Height (ft)</label>
                  <input
                    type="number"
                    min="7"
                    max="40"
                    step="0.5"
                    value={parameters.floorHeightFt}
                    onChange={(e) => onUpdateParameters({ floorHeightFt: Math.max(6, parseFloat(e.target.value) || 10) })}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Ext. Wall (inch)</label>
                  <input
                    type="number"
                    min="4"
                    max="18"
                    step="0.5"
                    value={parameters.externalWallThicknessIn}
                    onChange={(e) => onUpdateParameters({ externalWallThicknessIn: Math.max(4, parseFloat(e.target.value) || 9) })}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Int. Wall (inch)</label>
                  <input
                    type="number"
                    min="3"
                    max="12"
                    step="0.5"
                    value={parameters.internalWallThicknessIn}
                    onChange={(e) => onUpdateParameters({ internalWallThicknessIn: Math.max(3, parseFloat(e.target.value) || 4.5) })}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Building Configuration</label>
                  <select
                    value={parameters.buildingConfig}
                    onChange={(e) => onUpdateParameters({ buildingConfig: e.target.value as BuildingConfiguration })}
                    className="saas-select py-1.5 px-2.5 text-xs"
                  >
                    <option value="independent_house">Independent House</option>
                    <option value="duplex_villa">Duplex / Triplex Villa</option>
                    <option value="multi_storey_apartment">Multi-Storey Apartment</option>
                    <option value="commercial_complex">Commercial / Office / Mall</option>
                    <option value="institutional_campus">Institutional / School / College</option>
                    <option value="hospital_healthcare">Hospital / Healthcare</option>
                    <option value="industrial_shed_peb">Industrial Shed / PEB / Warehouse</option>
                    <option value="hospitality_public">Hospitality / Public Building</option>
                    <option value="civil_infrastructure">Other Civil Infrastructure</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Foundation Type</label>
                  <select
                    value={parameters.foundationType}
                    onChange={(e) => onUpdateParameters({ foundationType: e.target.value as FoundationType })}
                    className="saas-select py-1.5 px-2.5 text-xs"
                  >
                    <option value="isolated_footing">Isolated Footings</option>
                    <option value="combined_footing">Combined Footings</option>
                    <option value="raft_foundation">Raft / Mat Foundation</option>
                    <option value="pile_foundation">Pile Foundation &amp; Pile Caps</option>
                    <option value="strip_footing">Strip / Load-Bearing Footing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Structural System</label>
                  <select
                    value={parameters.structuralSystem}
                    onChange={(e) => onUpdateParameters({ structuralSystem: e.target.value as StructuralSystem })}
                    className="saas-select py-1.5 px-2.5 text-xs"
                  >
                    <option value="rcc_framed">RCC Column-Beam Frame</option>
                    <option value="rcc_shear_wall">RCC Shear Wall / Core Frame</option>
                    <option value="load_bearing_masonry">Load-Bearing Masonry</option>
                    <option value="peb_steel_frame">PEB Structural Steel Frame</option>
                    <option value="composite_steel_rcc">Composite Steel + RCC</option>
                    <option value="civil_retaining_tank">Civil Retaining / Tank Structure</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Roof Type</label>
                  <select
                    value={parameters.roofType}
                    onChange={(e) => onUpdateParameters({ roofType: e.target.value as RoofType })}
                    className="saas-select py-1.5 px-2.5 text-xs"
                  >
                    <option value="rcc_flat_slab">RCC Flat Slab</option>
                    <option value="rcc_sloped_roof">RCC Sloped Roof</option>
                    <option value="peb_metal_sheet">PEB Insulated Metal Sheet</option>
                    <option value="truss_roofing">Steel Truss + Sheeting</option>
                    <option value="open_civil_work">Open / Non-Roofed Civil Work</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Concrete Grade (IS 456)</label>
                  <select
                    value={parameters.concreteGrade}
                    onChange={(e) => onUpdateParameters({ concreteGrade: e.target.value as ConcreteGrade })}
                    className="saas-select py-1.5 px-2.5 text-xs font-mono"
                  >
                    <option value="M15">M15 (1:2:4)</option>
                    <option value="M20">M20 (1:1.5:3)</option>
                    <option value="M25">M25 (Design Mix)</option>
                    <option value="M30">M30 (High Strength)</option>
                    <option value="M35">M35 (Heavy Structural)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Steel Grade (IS 1786)</label>
                  <select
                    value={parameters.steelGrade}
                    onChange={(e) => onUpdateParameters({ steelGrade: e.target.value as SteelGrade })}
                    className="saas-select py-1.5 px-2.5 text-xs font-mono"
                  >
                    <option value="Fe415">Fe 415</option>
                    <option value="Fe500">Fe 500</option>
                    <option value="Fe500D">Fe 500D (Ductile)</option>
                    <option value="Fe550D">Fe 550D (High Strength)</option>
                  </select>
                </div>
              </div>

              {/* Editable Consumption Assumptions */}
              <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
                <button
                  type="button"
                  onClick={() => setShowConsumptionEditor(!showConsumptionEditor)}
                  className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
                >
                  <span>{showConsumptionEditor ? 'Hide' : 'Edit'} Thumb-Rule Consumption Coefficients</span>
                </button>

                {showConsumptionEditor && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2.5">
                    <div>
                      <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Cement (bag/sf)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={parameters.cementBagsPerSqFt}
                        onChange={(e) => onUpdateParameters({ cementBagsPerSqFt: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="saas-input py-1 px-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Steel (kg/sf)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={parameters.steelKgPerSqFt}
                        onChange={(e) => onUpdateParameters({ steelKgPerSqFt: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="saas-input py-1 px-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Sand (cft/sf)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        value={parameters.sandCftPerSqFt}
                        onChange={(e) => onUpdateParameters({ sandCftPerSqFt: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="saas-input py-1 px-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Aggr. (cft/sf)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        value={parameters.aggregateCftPerSqFt}
                        onChange={(e) => onUpdateParameters({ aggregateCftPerSqFt: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="saas-input py-1 px-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Bricks (pcs/sf)</label>
                      <input
                        type="number"
                        step="0.2"
                        min="0"
                        value={parameters.bricksPerSqFt}
                        onChange={(e) => onUpdateParameters({ bricksPerSqFt: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="saas-input py-1 px-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Progressive Disclosure 2: Collapsible Editable Local Rates & Regional Profiles */}
        <div className="border-t border-zinc-100 dark:border-zinc-800 pt-3.5">
          <button
            type="button"
            onClick={() => setShowRateEditor(!showRateEditor)}
            className="w-full flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-teal-600 dark:hover:text-teal-400 transition"
          >
            <div className="flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Customize Local Material Rates &amp; Markups ({activeRegion.name})</span>
            </div>
            {showRateEditor ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showRateEditor && (
            <div className="mt-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 animate-fadeIn">
              {/* Regional Rate Profile Selector */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                  <MapPin className="w-3 h-3 text-teal-600" />
                  <span>Regional Reference Profile (Editable)</span>
                </label>
                <select
                  value={rateConfig.regionId}
                  onChange={(e) => onRegionChange(e.target.value as RegionalCityId)}
                  className="saas-select py-1.5 px-2.5 text-xs font-semibold"
                >
                  {REGIONAL_RATE_PROFILES.map((reg) => (
                    <option key={reg.id} value={reg.id}>
                      {reg.name} ({reg.state}) — Mat ×{reg.materialIndex.toFixed(2)} / Lab ×{reg.labourIndex.toFixed(2)}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-zinc-400 leading-snug">
                  Source: {activeRegion.source} • Ref: {activeRegion.lastUpdated}. Indicative reference rates only — edit locally below.
                </p>
              </div>

              {/* Primary Commodity Rates */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Cement (₹/bag)</label>
                  <input
                    type="number"
                    value={prices.cement}
                    onChange={(e) => onPriceChange('cement', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Steel (₹/kg)</label>
                  <input
                    type="number"
                    value={prices.steel}
                    onChange={(e) => onPriceChange('steel', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Sand (₹/cu ft)</label>
                  <input
                    type="number"
                    value={prices.sand}
                    onChange={(e) => onPriceChange('sand', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Aggregate (₹/cu ft)</label>
                  <input
                    type="number"
                    value={prices.aggregate}
                    onChange={(e) => onPriceChange('aggregate', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">Bricks (₹/piece)</label>
                  <input
                    type="number"
                    value={prices.bricks}
                    onChange={(e) => onPriceChange('bricks', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              {/* Rate Multipliers, Wastage, Overhead, Profit & GST */}
              <div className="pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800/70 space-y-2">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                  BOQ Multipliers, Wastage &amp; Project Markups
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Material Factor</label>
                    <input
                      type="number"
                      step="0.02"
                      min="0.1"
                      value={rateConfig.materialMultiplier}
                      onChange={(e) => onRateConfigChange({ regionId: 'custom', materialMultiplier: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Labour Factor</label>
                    <input
                      type="number"
                      step="0.02"
                      min="0.1"
                      value={rateConfig.labourMultiplier}
                      onChange={(e) => onRateConfigChange({ regionId: 'custom', labourMultiplier: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Equipment Factor</label>
                    <input
                      type="number"
                      step="0.02"
                      min="0.1"
                      value={rateConfig.equipmentMultiplier}
                      onChange={(e) => onRateConfigChange({ regionId: 'custom', equipmentMultiplier: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Transport (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={rateConfig.transportPerUnitPct}
                      onChange={(e) => onRateConfigChange({ transportPerUnitPct: Math.max(0, parseFloat(e.target.value) || 0) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Wastage (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="25"
                      value={rateConfig.wastagePercent}
                      onChange={(e) => onRateConfigChange({ wastagePercent: Math.max(0, parseFloat(e.target.value) || 0) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Overhead (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={rateConfig.overheadPercent}
                      onChange={(e) => onRateConfigChange({ overheadPercent: Math.max(0, parseFloat(e.target.value) || 0) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Profit (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={rateConfig.contractorProfitPercent}
                      onChange={(e) => onRateConfigChange({ contractorProfitPercent: Math.max(0, parseFloat(e.target.value) || 0) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">GST (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={rateConfig.gstPercent}
                      onChange={(e) => onRateConfigChange({ gstPercent: Math.max(0, parseFloat(e.target.value) || 0) })}
                      className="saas-input py-1 px-2 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <p className="text-[10px] text-zinc-400 italic">
                Commodity rates are saved automatically and synchronized across Toolique construction calculators.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Info Box (Preserved) */}
      <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/60 dark:border-teal-800/40 text-xs text-zinc-600 dark:text-zinc-400 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>IS 456 &amp; IS 1200 Preliminary Norms:</strong> Structural thumb-rules ({parameters.cementBagsPerSqFt} cement bags/sf, {parameters.steelKgPerSqFt} kg steel/sf) and 20-category BOQ dimensions are configurable estimates. Verify foundation depth and reinforcement ratios with a licensed structural engineer.
        </p>
      </div>
    </div>
  );
}
