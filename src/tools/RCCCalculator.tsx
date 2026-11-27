import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Layers,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import MaterialTrendGraph from '../components/MaterialTrendGraph';
import { CopyButton, ShareWhatsApp, UnitSwitcher } from '../components/common';
import BBSGeneratorPanel from '../components/rcc/BBSGeneratorPanel';
import ConcreteAndShutteringLab from '../components/rcc/ConcreteAndShutteringLab';
import MemberDimensionInputs from '../components/rcc/MemberDimensionInputs';
import ProcurementAndCostPanel from '../components/rcc/ProcurementAndCostPanel';
import ProjectBOQSchedulePanel from '../components/rcc/ProjectBOQSchedulePanel';
import ProjectHeaderAndPresets, {
  type SavedRCCProjectRecord,
} from '../components/rcc/ProjectHeaderAndPresets';
import { DEFAULT_CIVIL_RATES, getStoredRates, saveStoredRates } from '../data/civilRatesData';
import {
  type BBSRowInput,
  type ConcreteGradeCode,
  type ConcreteMixMode,
  type DesignMixInputs,
  type EvaluateMemberParams,
  type MemberDimensionsPayload,
  type ProjectFloor,
  type RCCBOQMemberItem,
  type RCCCostMarkupConfig,
  type RCCElementType,
  type RCCProjectMetadata,
  type RCCProjectPreset,
  type RCCRateSettings,
  type RCCReportPayload,
  type ShutteringMaterialType,
  type ShutteringRateUnit,
  type SteelGradeCode,
  type UnitMode,
  DEFAULT_DESIGN_MIX_BY_GRADE,
  DEFAULT_RCC_MARKUPS,
  DEFAULT_RCC_RATES,
  RCC_MEMBER_CATALOG,
  RCC_MIX_GRADES,
  aggregateBOQItems,
  buildMaterialProcurementSchedule,
  calculateConcreteMaterials,
  calculateProjectCostBreakdown,
  calculateShutteringStatement,
  calculateSteelFromRatio,
  createBOQMemberItem,
  duplicateFloorWithMembers,
  evaluateRCCMember,
  exportRCCToCSV,
  exportRCCToExcel,
  exportRCCToPDF,
  reindexBOQItems,
  reorderBOQItem,
  summarizeBBS,
} from '../utils/rcc';

export { RCC_MIX_GRADES, type RCCElementType };

const SAVED_PROJECTS_KEY = 'toolique_rcc_projects_v1';

const DEFAULT_DIMENSIONS: MemberDimensionsPayload = {
  length: 6.0,
  width: 4.5,
  depthOrThick: 125,
  height: 3.0,
  diameter: 350,
  stepsCount: 10,
  tread: 250,
  riser: 150,
  waistThick: 125,
  chajjaProj: 600,
  chajjaThick: 75,
  tankHeight: 2.5,
  tankBaseThick: 200,
  includeTopSlab: true,
  directVolume: 10,
};

function getMemberDefaultDimensions(type: RCCElementType, mode: UnitMode): MemberDimensionsPayload {
  const isFt = mode === 'feet';
  const base: MemberDimensionsPayload = { ...DEFAULT_DIMENSIONS };
  if (type === 'beam' || type === 'combined_beam' || type === 'cantilever_beam') {
    return {
      ...base,
      length: isFt ? 15 : 4.5,
      width: isFt ? 9 : 230,
      depthOrThick: isFt ? 15 : 375,
      tipDepth: isFt ? 10 : 250,
      slabThicknessDeduct: 0,
    };
  }
  if (type === 'column_rect' || type === 'column_round') {
    return {
      ...base,
      width: isFt ? 12 : 300,
      depthOrThick: isFt ? 12 : 300,
      diameter: isFt ? 14 : 350,
      height: isFt ? 10 : 3.0,
    };
  }
  if (
    type === 'footing' ||
    type === 'combined_footing' ||
    type === 'strip_footing' ||
    type === 'raft_foundation' ||
    type === 'pile_cap' ||
    type === 'stepped_footing'
  ) {
    return {
      ...base,
      length: type === 'raft_foundation' ? (isFt ? 40 : 12) : type === 'combined_footing' ? (isFt ? 10 : 3.2) : isFt ? 5 : 1.5,
      width: type === 'raft_foundation' ? (isFt ? 30 : 9) : isFt ? 5 : 1.5,
      depthOrThick: isFt ? 16 : 400,
    };
  }
  if (type === 'retaining_wall' || type === 'rcc_wall' || type === 'compound_wall') {
    return {
      ...base,
      length: isFt ? 20 : 6.0,
      height: isFt ? 9 : 2.7,
      depthOrThick: isFt ? 8 : 200,
    };
  }
  if (type === 'stairs') {
    return {
      ...base,
      width: isFt ? 4 : 1.2,
      stepsCount: 10,
      tread: isFt ? 10 : 250,
      riser: isFt ? 6 : 150,
      waistThick: isFt ? 5 : 125,
      landingLength: 0,
    };
  }
  if (type === 'lintel_chajja') {
    return {
      ...base,
      length: isFt ? 7 : 2.1,
      width: isFt ? 9 : 230,
      depthOrThick: isFt ? 6 : 150,
      chajjaProj: isFt ? 24 : 600,
      chajjaThick: isFt ? 3 : 75,
    };
  }
  if (type === 'water_tank') {
    return {
      ...base,
      length: isFt ? 16 : 5.0,
      width: isFt ? 12 : 3.5,
      tankHeight: isFt ? 8 : 2.5,
      depthOrThick: isFt ? 8 : 200,
      tankBaseThick: isFt ? 8 : 200,
      includeTopSlab: true,
    };
  }
  return {
    ...base,
    length: isFt ? 20 : 6.0,
    width: isFt ? 15 : 4.5,
    depthOrThick: isFt ? 5 : 125,
  };
}

export default function RCCCalculator() {
  // Project Metadata & Persistence
  const [project, setProject] = useState<RCCProjectMetadata>(() => ({
    projectName: 'Sample RCC Structural Estimate',
    clientName: '',
    projectLocation: 'India',
    projectType: 'Residential',
    calculationDate: new Date().toISOString().slice(0, 10),
    unitMode: 'metric',
  }));
  const [savedProjects, setSavedProjects] = useState<SavedRCCProjectRecord[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_PROJECTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [activeSavedId, setActiveSavedId] = useState<string>('');
  const [statusBanner, setStatusBanner] = useState<string>('');

  // Floors
  const [floors, setFloors] = useState<ProjectFloor[]>([
    { id: 'fl_1', name: 'Ground Floor', order: 1 },
  ]);
  const [activeFloorId, setActiveFloorId] = useState<string>('fl_1');

  // Active Member Form State
  const [memberGroupTab, setMemberGroupTab] = useState<string>('all');
  const [elementType, setElementType] = useState<RCCElementType>('slab');
  const [unitMode, setUnitMode] = useState<UnitMode>('metric');
  const [mixGrade, setMixGrade] = useState<ConcreteGradeCode>('M20');
  const [mixMode, setMixMode] = useState<ConcreteMixMode>('nominal');
  const [designMix, setDesignMix] = useState<DesignMixInputs>(DEFAULT_DESIGN_MIX_BY_GRADE.M20);
  const [quantity, setQuantity] = useState<number>(1);
  const [wastagePercent, setWastagePercent] = useState<number>(5);
  const [steelWastagePercent, setSteelWastagePercent] = useState<number>(3);
  const [steelPercent, setSteelPercent] = useState<number>(1.0);
  const [steelGrade, setSteelGrade] = useState<SteelGradeCode>('Fe 500D');
  const [includeAdmixture, setIncludeAdmixture] = useState<boolean>(true);
  const [memberCustomDesc, setMemberCustomDesc] = useState<string>('');
  const [dimensions, setDimensions] = useState<MemberDimensionsPayload>(() =>
    getMemberDefaultDimensions('slab', 'metric')
  );
  const [editingBoqItemId, setEditingBoqItemId] = useState<string | null>(null);
  const [showFormulaDetails, setShowFormulaDetails] = useState<boolean>(false);

  // Shuttering Settings
  const [shutteringMaterial, setShutteringMaterial] = useState<ShutteringMaterialType>('plywood_12mm');
  const [shutteringRateUnit, setShutteringRateUnit] = useState<ShutteringRateUnit>('sqft');
  const [shutteringReuseCycles, setShutteringReuseCycles] = useState<number>(1);
  const [shutteringWastagePercent, setShutteringWastagePercent] = useState<number>(5);

  // Rates & Markups (synced with localStorage civil_material_rates)
  const [prices, setPrices] = useState(getStoredRates());
  const [rates, setRates] = useState<RCCRateSettings>(() => {
    const stored = getStoredRates();
    return {
      ...DEFAULT_RCC_RATES,
      cementBag: stored.cement || DEFAULT_CIVIL_RATES.cement,
      sandCft: stored.sand || DEFAULT_CIVIL_RATES.sand,
      aggregateCft: stored.aggregate || DEFAULT_CIVIL_RATES.aggregate,
      steelKg: stored.steel || DEFAULT_CIVIL_RATES.steel,
      shutteringMaterialPerUnit: stored.shuttering || DEFAULT_RCC_RATES.shutteringMaterialPerUnit,
    };
  });
  const [markups, setMarkups] = useState<RCCCostMarkupConfig>(DEFAULT_RCC_MARKUPS);

  // Multi-element BOQ & BBS
  const [boqItems, setBoqItems] = useState<RCCBOQMemberItem[]>([]);
  const [bbsRows, setBbsRows] = useState<BBSRowInput[]>([]);
  const [bbsWastagePercent, setBbsWastagePercent] = useState<number>(3);
  const [bindingWireKgPerMT, setBindingWireKgPerMT] = useState<number>(9);
  const [useBBSForProcurement, setUseBBSForProcurement] = useState<boolean>(false);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'boq' | 'bbs' | 'mix_shutter' | 'cost'>('boq');

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 3000);
  };

  // Sync Storage Rates across calculators
  useEffect(() => {
    const handleStorage = () => {
      const s = getStoredRates();
      setPrices(s);
      setRates((prev) => ({
        ...prev,
        cementBag: s.cement || prev.cementBag,
        sandCft: s.sand || prev.sandCft,
        aggregateCft: s.aggregate || prev.aggregateCft,
        steelKg: s.steel || prev.steelKg,
      }));
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleSelectElementType = (nextType: RCCElementType) => {
    setElementType(nextType);
    setEditingBoqItemId(null);
    setMemberCustomDesc('');
    setSteelPercent(RCC_MEMBER_CATALOG[nextType].stdSteelPct);
    setDimensions(getMemberDefaultDimensions(nextType, unitMode));
  };

  const handleUnitModeChange = (nextMode: UnitMode) => {
    setUnitMode(nextMode);
    setProject((p) => ({ ...p, unitMode: nextMode }));
    setDimensions(getMemberDefaultDimensions(elementType, nextMode));
  };

  const handleMixGradeChange = (nextGrade: ConcreteGradeCode) => {
    setMixGrade(nextGrade);
    setDesignMix(DEFAULT_DESIGN_MIX_BY_GRADE[nextGrade]);
  };

  const handlePriceChange = (key: keyof typeof DEFAULT_CIVIL_RATES, val: number) => {
    const clean = Math.max(0, val || 0);
    const updated = { ...prices, [key]: clean };
    setPrices(updated);
    saveStoredRates({ [key]: clean });
    setRates((prev) => ({
      ...prev,
      ...(key === 'cement' ? { cementBag: clean } : {}),
      ...(key === 'sand' ? { sandCft: clean } : {}),
      ...(key === 'aggregate' ? { aggregateCft: clean } : {}),
      ...(key === 'steel' ? { steelKg: clean } : {}),
      ...(key === 'shuttering' ? { shutteringMaterialPerUnit: clean } : {}),
    }));
  };

  const handleRateSettingChange = (key: keyof RCCRateSettings, val: number) => {
    const clean = Math.max(0, val || 0);
    setRates((prev) => ({ ...prev, [key]: clean }));
    if (key === 'cementBag') saveStoredRates({ cement: clean });
    if (key === 'sandCft') saveStoredRates({ sand: clean });
    if (key === 'aggregateCft') saveStoredRates({ aggregate: clean });
    if (key === 'steelKg') saveStoredRates({ steel: clean });
    if (key === 'shutteringMaterialPerUnit') saveStoredRates({ shuttering: clean });
  };

  const currentEvalParams: EvaluateMemberParams = useMemo(
    () => ({
      elementType,
      unitMode,
      quantity,
      mixGrade,
      mixMode,
      designMix,
      concreteWastagePercent: wastagePercent,
      steelPercent,
      steelWastagePercent,
      includeAdmixture,
      dimensions,
      rates,
      shutteringMaterial,
      shutteringRateUnit,
      shutteringReuseCycles,
      shutteringWastagePercent,
    }),
    [
      elementType,
      unitMode,
      quantity,
      mixGrade,
      mixMode,
      designMix,
      wastagePercent,
      steelPercent,
      steelWastagePercent,
      includeAdmixture,
      dimensions,
      rates,
      shutteringMaterial,
      shutteringRateUnit,
      shutteringReuseCycles,
      shutteringWastagePercent,
    ]
  );

  // Active member live calculation
  const activeEval = useMemo(() => evaluateRCCMember(currentEvalParams), [currentEvalParams]);

  // Consolidated BOQ & BBS calculations
  const consolidatedBOQ = useMemo(() => aggregateBOQItems(boqItems), [boqItems]);
  const bbsSummary = useMemo(
    () => summarizeBBS(bbsRows, bbsWastagePercent, bindingWireKgPerMT),
    [bbsRows, bbsWastagePercent, bindingWireKgPerMT]
  );

  // Project-level Procurement & Cost Breakdown (uses consolidated BOQ when items exist, otherwise active member)
  const projectConcreteResult = useMemo(() => {
    if (boqItems.length === 0) return activeEval.concrete;
    return calculateConcreteMaterials({
      rawWetVolumeM3: consolidatedBOQ.rawWetVolumeM3,
      wastagePercent,
      grade: mixGrade,
      mixMode,
      includeAdmixture,
      designMix,
    });
  }, [boqItems.length, activeEval.concrete, consolidatedBOQ.rawWetVolumeM3, wastagePercent, mixGrade, mixMode, includeAdmixture, designMix]);

  const projectShutteringResult = useMemo(() => {
    if (boqItems.length === 0) return activeEval.shuttering;
    return calculateShutteringStatement({
      netContactAreaSqM: consolidatedBOQ.totalShutteringSqM,
      materialType: shutteringMaterial,
      rateUnit: shutteringRateUnit,
      materialRatePerUnit: rates.shutteringMaterialPerUnit,
      labourRatePerUnit: rates.shutteringLabourPerUnit,
      reuseCycles: shutteringReuseCycles,
      wastagePercent: shutteringWastagePercent,
    });
  }, [
    boqItems.length,
    activeEval.shuttering,
    consolidatedBOQ.totalShutteringSqM,
    shutteringMaterial,
    shutteringRateUnit,
    rates.shutteringMaterialPerUnit,
    rates.shutteringLabourPerUnit,
    shutteringReuseCycles,
    shutteringWastagePercent,
  ]);

  const projectSteelRatioResult = useMemo(() => {
    if (boqItems.length === 0) return activeEval.steel;
    return calculateSteelFromRatio(
      consolidatedBOQ.rawWetVolumeM3,
      consolidatedBOQ.rawWetVolumeM3 > 0
        ? (consolidatedBOQ.totalSteelKg / (consolidatedBOQ.rawWetVolumeM3 * 7850)) * 100
        : 0,
      elementType,
      0
    );
  }, [boqItems.length, activeEval.steel, consolidatedBOQ.rawWetVolumeM3, consolidatedBOQ.totalSteelKg, elementType]);

  const projectProcurement = useMemo(
    () =>
      buildMaterialProcurementSchedule({
        concrete: projectConcreteResult,
        steelRatioResult: projectSteelRatioResult,
        shuttering: projectShutteringResult,
        rates,
        bbsSummary,
        useBBSSteelIfAvailable: useBBSForProcurement,
      }),
    [projectConcreteResult, projectSteelRatioResult, projectShutteringResult, rates, bbsSummary, useBBSForProcurement]
  );

  const projectCostBreakdown = useMemo(
    () =>
      calculateProjectCostBreakdown({
        procurement: projectProcurement,
        concreteVolM3: projectConcreteResult.wetVolumeWithWastageM3,
        rates,
        markups,
      }),
    [projectProcurement, projectConcreteResult.wetVolumeWithWastageM3, rates, markups]
  );

  // Add or Save Edited BOQ Item
  const handleAddOrUpdateBOQ = () => {
    const activeFloor = floors.find((f) => f.id === activeFloorId) || floors[0];
    if (editingBoqItemId) {
      setBoqItems((prev) =>
        prev.map((it) =>
          it.id === editingBoqItemId
            ? createBOQMemberItem({
                id: it.id,
                itemNumber: it.itemNumber,
                floorId: activeFloor.id,
                floorName: activeFloor.name,
                description: memberCustomDesc,
                evalParams: currentEvalParams,
                steelGrade,
              })
            : it
        )
      );
      setEditingBoqItemId(null);
      setMemberCustomDesc('');
      notify('BOQ member updated!');
      return;
    }

    const newItem = createBOQMemberItem({
      itemNumber: boqItems.length + 1,
      floorId: activeFloor.id,
      floorName: activeFloor.name,
      description: memberCustomDesc,
      evalParams: currentEvalParams,
      steelGrade,
    });
    setBoqItems((prev) => [...prev, newItem]);
    setMemberCustomDesc('');
    notify(`Added ${newItem.memberLabel} to ${activeFloor.name}`);
  };

  const handleEditBOQItem = (item: RCCBOQMemberItem) => {
    setEditingBoqItemId(item.id);
    setActiveFloorId(item.floorId);
    setElementType(item.elementType);
    setUnitMode(item.unitMode);
    setQuantity(item.quantity);
    setMixGrade(item.mixGrade);
    setMixMode(item.mixMode);
    if (item.designMix) setDesignMix(item.designMix);
    setSteelGrade(item.steelGrade);
    setSteelPercent(item.steelPercent);
    setSteelWastagePercent(item.steelWastagePercent);
    setWastagePercent(item.concreteWastagePercent);
    setIncludeAdmixture(item.includeAdmixture);
    setDimensions(item.dimensions);
    setMemberCustomDesc(item.description);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const handleDuplicateBOQItem = (itemId: string) => {
    const src = boqItems.find((i) => i.id === itemId);
    if (!src) return;
    const copy: RCCBOQMemberItem = {
      ...src,
      id: `rcc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      description: `${src.description} (Copy)`,
    };
    setBoqItems((prev) => reindexBOQItems([...prev, copy]));
  };

  const handleRecalculateBOQItem = (itemId: string) => {
    setBoqItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? createBOQMemberItem({
              id: it.id,
              itemNumber: it.itemNumber,
              floorId: it.floorId,
              floorName: it.floorName,
              description: it.description,
              steelGrade: it.steelGrade,
              evalParams: {
                elementType: it.elementType,
                unitMode: it.unitMode,
                quantity: it.quantity,
                mixGrade: it.mixGrade,
                mixMode: it.mixMode,
                designMix: it.designMix,
                concreteWastagePercent: it.concreteWastagePercent,
                steelPercent: it.steelPercent,
                steelWastagePercent: it.steelWastagePercent,
                includeAdmixture: it.includeAdmixture,
                dimensions: it.dimensions,
                rates,
                shutteringMaterial,
                shutteringRateUnit,
                shutteringReuseCycles,
                shutteringWastagePercent,
              },
            })
          : it
      )
    );
  };

  const handleRecalculateAllBOQ = () => {
    setBoqItems((prev) =>
      prev.map((it) =>
        createBOQMemberItem({
          id: it.id,
          itemNumber: it.itemNumber,
          floorId: it.floorId,
          floorName: it.floorName,
          description: it.description,
          steelGrade: it.steelGrade,
          evalParams: {
            elementType: it.elementType,
            unitMode: it.unitMode,
            quantity: it.quantity,
            mixGrade: it.mixGrade,
            mixMode: it.mixMode,
            designMix: it.designMix,
            concreteWastagePercent: it.concreteWastagePercent,
            steelPercent: it.steelPercent,
            steelWastagePercent: it.steelWastagePercent,
            includeAdmixture: it.includeAdmixture,
            dimensions: it.dimensions,
            rates,
            shutteringMaterial,
            shutteringRateUnit,
            shutteringReuseCycles,
            shutteringWastagePercent,
          },
        })
      )
    );
    notify('All BOQ members recalculated with current rates.');
  };

  // Floor Management
  const handleAddFloor = (name: string) => {
    const newFl: ProjectFloor = {
      id: `fl_${Date.now()}`,
      name,
      order: floors.length + 1,
    };
    setFloors((prev) => [...prev, newFl]);
    setActiveFloorId(newFl.id);
  };

  const handleDuplicateFloor = (sourceFloorId: string, newName: string) => {
    const res = duplicateFloorWithMembers({
      floors,
      items: boqItems,
      sourceFloorId,
      newFloorName: newName,
    });
    setFloors(res.floors);
    setBoqItems(res.items);
    setActiveFloorId(res.newFloor.id);
    notify(`Duplicated floor as ${newName}`);
  };

  const handleCopyFloorMembers = (sourceFloorId: string, targetFloorId: string) => {
    const targetFloor = floors.find((f) => f.id === targetFloorId);
    if (!targetFloor) return;
    const srcItems = boqItems.filter((it) => it.floorId === sourceFloorId);
    const copied = srcItems.map((it) => ({
      ...it,
      id: `rcc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      floorId: targetFloor.id,
      floorName: targetFloor.name,
    }));
    setBoqItems((prev) => reindexBOQItems([...prev, ...copied]));
    notify(`Copied ${copied.length} member(s) to ${targetFloor.name}`);
  };

  const handleDeleteFloor = (floorId: string) => {
    if (floors.length <= 1) return;
    const remaining = floors.filter((f) => f.id !== floorId);
    setFloors(remaining);
    setBoqItems((prev) => reindexBOQItems(prev.filter((it) => it.floorId !== floorId)));
    if (activeFloorId === floorId) {
      setActiveFloorId(remaining[0].id);
    }
  };

  // Preset Loader
  const handleApplyPreset = (preset: RCCProjectPreset) => {
    setProject((p) => ({
      ...p,
      projectName: `${preset.name} RCC Estimate`,
      projectType: preset.projectTypeLabel,
      unitMode: 'metric',
    }));
    setUnitMode('metric');
    setMixGrade(preset.defaultMixGrade);
    setMixMode(preset.defaultMixGrade === 'M20' || preset.defaultMixGrade === 'M15' || preset.defaultMixGrade === 'M10' ? 'nominal' : 'design');
    setDesignMix(DEFAULT_DESIGN_MIX_BY_GRADE[preset.defaultMixGrade]);
    setSteelGrade(preset.defaultSteelGrade);
    setFloors(preset.floors);
    setActiveFloorId(preset.floors[0].id);

    const createdItems = preset.members.map((m, idx) => {
      const fl = preset.floors.find((f) => f.name === m.floorName) || preset.floors[0];
      return createBOQMemberItem({
        itemNumber: idx + 1,
        floorId: fl.id,
        floorName: fl.name,
        description: m.description,
        steelGrade: preset.defaultSteelGrade,
        evalParams: {
          elementType: m.elementType,
          unitMode: 'metric',
          quantity: m.quantity,
          mixGrade: m.mixGrade,
          mixMode: m.mixGrade === 'M20' || m.mixGrade === 'M15' || m.mixGrade === 'M10' ? 'nominal' : 'design',
          designMix: DEFAULT_DESIGN_MIX_BY_GRADE[m.mixGrade],
          concreteWastagePercent: wastagePercent,
          steelPercent: m.steelPercent,
          steelWastagePercent,
          includeAdmixture,
          dimensions: m.dimensions,
          rates,
          shutteringMaterial,
          shutteringRateUnit,
          shutteringReuseCycles,
          shutteringWastagePercent,
        },
      });
    });

    setBoqItems(createdItems);
    notify(`Loaded sample ${preset.name} preset (${createdItems.length} editable members).`);
  };

  // LocalStorage Project Save / Load / Delete / JSON
  const persistSavedProjects = (nextList: SavedRCCProjectRecord[]) => {
    setSavedProjects(nextList);
    try {
      localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleSaveProject = () => {
    const id = activeSavedId || `rcc_proj_${Date.now()}`;
    const rec: SavedRCCProjectRecord = {
      id,
      updatedAt: new Date().toISOString(),
      metadata: project,
      floors,
      boqItems,
    };
    const exists = savedProjects.some((p) => p.id === id);
    const next = exists
      ? savedProjects.map((p) => (p.id === id ? rec : p))
      : [rec, ...savedProjects];
    persistSavedProjects(next);
    setActiveSavedId(id);
    notify('Project saved locally!');
  };

  const handleLoadProject = (recordId: string) => {
    const found = savedProjects.find((p) => p.id === recordId);
    if (!found) return;
    setActiveSavedId(found.id);
    setProject(found.metadata);
    setUnitMode(found.metadata.unitMode || 'metric');
    setFloors(found.floors);
    setActiveFloorId(found.floors[0]?.id || 'fl_1');
    setBoqItems(found.boqItems);
    notify(`Loaded project "${found.metadata.projectName}"`);
  };

  const handleNewProject = () => {
    setActiveSavedId('');
    setProject({
      projectName: 'New RCC Estimate',
      clientName: '',
      projectLocation: 'India',
      projectType: 'Residential',
      calculationDate: new Date().toISOString().slice(0, 10),
      unitMode: 'metric',
    });
    setFloors([{ id: 'fl_1', name: 'Ground Floor', order: 1 }]);
    setActiveFloorId('fl_1');
    setBoqItems([]);
    setBbsRows([]);
    notify('Started new blank project');
  };

  const handleDuplicateProject = () => {
    setActiveSavedId('');
    setProject((p) => ({ ...p, projectName: `${p.projectName} (Copy)` }));
    notify('Duplicated current project in workspace (click Save to store).');
  };

  const handleDeleteSavedProject = (recordId: string) => {
    const next = savedProjects.filter((p) => p.id !== recordId);
    persistSavedProjects(next);
    if (activeSavedId === recordId) setActiveSavedId('');
    notify('Saved project deleted');
  };

  const handleExportProjectJSON = () => {
    const data = {
      schemaVersion: 'toolique-rcc-v2',
      project,
      floors,
      boqItems,
      bbsRows,
      rates,
      markups,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.projectName.replace(/\s+/g, '_')}_RCC_Project.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportProjectJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (parsed?.project && Array.isArray(parsed?.boqItems)) {
          setProject(parsed.project);
          if (Array.isArray(parsed.floors) && parsed.floors.length > 0) {
            setFloors(parsed.floors);
            setActiveFloorId(parsed.floors[0].id);
          }
          setBoqItems(parsed.boqItems);
          if (Array.isArray(parsed.bbsRows)) setBbsRows(parsed.bbsRows);
          if (parsed.rates) setRates(parsed.rates);
          if (parsed.markups) setMarkups(parsed.markups);
          notify('RCC Project JSON imported!');
        } else {
          notify('Invalid RCC JSON file.');
        }
      } catch {
        notify('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    setElementType('slab');
    setUnitMode('metric');
    setMixGrade('M20');
    setMixMode('nominal');
    setDesignMix(DEFAULT_DESIGN_MIX_BY_GRADE.M20);
    setQuantity(1);
    setWastagePercent(5);
    setSteelWastagePercent(3);
    setSteelPercent(1.0);
    setSteelGrade('Fe 500D');
    setEditingBoqItemId(null);
    setDimensions(getMemberDefaultDimensions('slab', 'metric'));
    setPrices(DEFAULT_CIVIL_RATES);
    saveStoredRates(DEFAULT_CIVIL_RATES);
    setRates(DEFAULT_RCC_RATES);
    setMarkups(DEFAULT_RCC_MARKUPS);
  };

  const reportPayload: RCCReportPayload = {
    project,
    floors,
    boqItems,
    consolidatedTotals: consolidatedBOQ,
    activeConcrete: projectConcreteResult,
    activeMixMode: mixMode,
    activeShuttering: projectShutteringResult,
    shutteringMaterialType: shutteringMaterial,
    shutteringReuseCycles,
    bbsSummary,
    procurement: projectProcurement,
    costBreakdown: projectCostBreakdown,
    rates,
    markups,
  };

  // Clipboard & WhatsApp Generators (Preserved)
  const getBOQSummaryText = (): string => {
    return `*RCC Structural BOQ & Reinforcement Schedule (Toolique)*
----------------------------------------
*Element:* ${activeEval.geometry.specDescription}
*Concrete Grade:* ${mixGrade} (${RCC_MIX_GRADES[mixGrade]?.name}) [${mixMode.toUpperCase()}]
*Concrete Volume:* ${activeEval.concrete.wetVolumeWithWastageM3} m³ (${activeEval.concrete.wetVolumeCuFt} cu.ft incl. ${wastagePercent}% wastage)
*Steel Ratio:* ${steelPercent}% (${steelGrade}) -> *${activeEval.steel.procurementSteelWeightKg.toLocaleString()} kg* (${activeEval.steel.steelTonnes} MT)
*Shuttering Area:* ${activeEval.shuttering.netContactAreaSqFt.toLocaleString()} sq.ft (${activeEval.shuttering.netContactAreaSqM} m²)
----------------------------------------
*MATERIALS BREAKDOWN:*
• Cement (50kg): ${activeEval.concrete.cementBags} Bags (${activeEval.concrete.cementTonnes} MT)
• Sand: ${activeEval.concrete.sandBrass} Brass (${activeEval.concrete.sandCuFt} cu.ft)
• Aggregate (10/20mm): ${activeEval.concrete.aggBrass} Brass (${activeEval.concrete.aggCuFt} cu.ft)
• Steel Rebar: ${activeEval.steel.procurementSteelWeightKg.toLocaleString()} kg (${activeEval.steel.steelTonnes} MT)
• Shuttering Formwork: ${activeEval.shuttering.netContactAreaSqFt} sq.ft (~${activeEval.shuttering.plywoodSheets32SqFt} sheets)
• GI Binding Wire: ~${activeEval.steel.bindingWireKg} kg | Cover Blocks: ~${activeEval.steel.coverBlocksCount} pcs
• Mixing Water: ~${activeEval.concrete.waterLiters} Liters
----------------------------------------
*ESTIMATED DIRECT COST (Mat + Lab + Equip + Trans): ₹${activeEval.totalCost.toLocaleString('en-IN')}*
----------------------------------------
Preliminary estimation per IS 456:2000, IS 10262 & IS 1786.`;
  };

  const getWhatsAppMessage = (): string => {
    let msg = `*🏗️ RCC STRUCTURAL BOQ & PROCUREMENT SCHEDULE*\n`;
    msg += `*Project:* ${project.projectName}\n`;
    msg += `*Standards:* IS 456:2000, IS 10262 & IS 2502\n\n`;
    if (boqItems.length > 0) {
      msg += `*📋 CONSOLIDATED PROJECT (${boqItems.length} Members across ${floors.length} Floor/s):*\n`;
      msg += `• Total Concrete: *${consolidatedBOQ.totalConcreteM3} m³*\n`;
      msg += `• Cement (50kg): *${projectProcurement.cement.bags} Bags*\n`;
      msg += `• Sand: *${projectProcurement.sand.brass} Brass* | Agg: *${projectProcurement.aggregate.brass} Brass*\n`;
      msg += `• Steel Rebar: *${projectProcurement.steel.procurementKg.toLocaleString()} kg* (*${projectProcurement.steel.tonnes} MT*)\n`;
      msg += `• Shuttering: *${consolidatedBOQ.totalShutteringSqFt.toLocaleString()} sq.ft*\n`;
      msg += `• Grand Total (incl. Markups & GST): *₹${projectCostBreakdown.grandTotal.toLocaleString('en-IN')}*\n`;
    } else {
      msg += `*Element:* ${activeEval.geometry.specDescription}\n`;
      msg += `*Concrete:* ${activeEval.concrete.wetVolumeWithWastageM3} m³ (${mixGrade})\n`;
      msg += `*Cement:* ${activeEval.concrete.cementBags} Bags | *Sand:* ${activeEval.concrete.sandBrass} Brass | *Agg:* ${activeEval.concrete.aggBrass} Brass\n`;
      msg += `*Steel (${steelGrade}):* ${activeEval.steel.procurementSteelWeightKg.toLocaleString()} kg (${activeEval.steel.steelTonnes} MT)\n`;
      msg += `*Estimated Direct Cost:* ₹${activeEval.totalCost.toLocaleString('en-IN')}\n`;
    }
    msg += `\n_Generated via Toolique.in RCC Calculator_`;
    return msg;
  };

  const memberGroupTabs = [
    { id: 'all', label: 'All (22)' },
    { id: 'foundation', label: 'Foundation (6)' },
    { id: 'columns', label: 'Columns (2)' },
    { id: 'beams', label: 'Beams (4)' },
    { id: 'slabs', label: 'Slabs (3)' },
    { id: 'walls_stairs', label: 'Walls & Stairs (4)' },
    { id: 'special', label: 'Special / Custom (3)' },
  ];

  const visibleCatalogMembers = useMemo(() => {
    const all = Object.values(RCC_MEMBER_CATALOG);
    if (memberGroupTab === 'all') return all;
    return all.filter((m) => m.groupTab === memberGroupTab);
  }, [memberGroupTab]);

  const activeMemberMeta = RCC_MEMBER_CATALOG[elementType];

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-left">
      {statusBanner && (
        <div className="p-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold text-center shadow-sm">
          {statusBanner}
        </div>
      )}

      {/* Action Toolbar (Preserved + Polished Carded Command Bar) */}
      <div className="p-3 sm:px-4 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
            IS 456 • IS 10262 • IS 1786 • IS 2502
          </span>
          {boqItems.length > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 font-mono">
              Project: ₹{projectCostBreakdown.grandTotal.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <UnitSwitcher<'metric' | 'feet'>
            value={unitMode}
            onChange={handleUnitModeChange}
            options={[
              { id: 'metric', label: 'Metric (m/mm)', shortLabel: 'Metric' },
              { id: 'feet', label: 'Imperial (ft/in)', shortLabel: 'Imperial' },
            ]}
          />

          <button
            type="button"
            onClick={() => exportRCCToPDF(reportPayload)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF Report</span>
          </button>

          <button
            type="button"
            onClick={() => exportRCCToExcel(reportPayload)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold hover:bg-emerald-100 transition shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          <button
            type="button"
            onClick={() => exportRCCToCSV(reportPayload)}
            className="px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition"
          >
            CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="p-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition"
            title="Print Report"
          >
            <Printer className="w-4 h-4" />
          </button>

          <ShareWhatsApp text={getWhatsAppMessage} label="Share" />

          <button
            type="button"
            onClick={handleReset}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            title="Reset Calculator"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Project Manager, Presets & Multi-Floor Switcher */}
      <ProjectHeaderAndPresets
        project={project}
        onUpdateProject={(patch) => setProject((p) => ({ ...p, ...patch }))}
        savedProjects={savedProjects}
        activeSavedId={activeSavedId}
        onNewProject={handleNewProject}
        onSaveProject={handleSaveProject}
        onLoadProject={handleLoadProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteSavedProject}
        onExportProjectJSON={handleExportProjectJSON}
        onImportProjectJSON={handleImportProjectJSON}
        onApplyPreset={handleApplyPreset}
        floors={floors}
        activeFloorId={activeFloorId}
        boqItems={boqItems}
        onSelectFloor={setActiveFloorId}
        onAddFloor={handleAddFloor}
        onDuplicateFloor={handleDuplicateFloor}
        onCopyFloorMembers={handleCopyFloorMembers}
        onDeleteFloor={handleDeleteFloor}
      />

      {/* 1. Structural Element Selector (Expanded 22 Members with Polished Card Grid) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <label className="text-xs font-extrabold text-zinc-800 dark:text-zinc-100 uppercase tracking-wider block">
                1. Select RCC Structural Member
              </label>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Active: <strong className="text-indigo-600 dark:text-indigo-400">{activeMemberMeta.name}</strong> ({activeMemberMeta.boqCategory} • {activeMemberMeta.clearCoverMm}mm clear cover)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {memberGroupTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMemberGroupTab(t.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                  memberGroupTab === t.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {visibleCatalogMembers.map((el) => {
            const isSelected = elementType === el.id;
            return (
              <button
                key={el.id}
                type="button"
                onClick={() => handleSelectElementType(el.id)}
                className={`group relative p-3 rounded-2xl border text-left transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between min-h-[84px] ${
                  isSelected
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20 shadow-sm'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 text-zinc-700 dark:text-zinc-300 hover:border-indigo-300 hover:bg-white dark:hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                    isSelected
                      ? 'bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                      : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                  }`}>
                    {el.boqCategory.split(' ')[0]}
                  </span>
                  {isSelected ? (
                    <span className="w-4 h-4 rounded-full bg-indigo-600 text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-zinc-400">{el.clearCoverMm}mm</span>
                  )}
                </div>

                <div>
                  <div className="text-xs font-extrabold truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {el.name}
                  </div>
                  <div className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5 font-mono">
                    ~{el.stdSteelPct}% steel
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Layout: Parameters (7) & Results (5) (Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Form Controls */}
        <div className="lg:col-span-7 space-y-5 p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          {/* Concrete Mix Grade & Mode + TMT Steel Rebar Grade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-zinc-600 dark:text-zinc-300">
                  Concrete Mix Grade (IS 456)
                </label>
                <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-md text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setMixMode('nominal')}
                    className={`px-1.5 py-0.5 rounded ${mixMode === 'nominal' ? 'bg-white dark:bg-zinc-900 text-indigo-600' : 'text-zinc-500'}`}
                  >
                    Nominal
                  </button>
                  <button
                    type="button"
                    onClick={() => setMixMode('design')}
                    className={`px-1.5 py-0.5 rounded ${mixMode === 'design' ? 'bg-white dark:bg-zinc-900 text-indigo-600' : 'text-zinc-500'}`}
                  >
                    Design
                  </button>
                </div>
              </div>
              <select
                value={mixGrade}
                onChange={(e) => handleMixGradeChange(e.target.value as ConcreteGradeCode)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {Object.values(RCC_MIX_GRADES).map((g) => (
                  <option key={g.grade} value={g.grade}>
                    {g.name} - {g.strengthMpa} MPa
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1">
                TMT Steel Rebar Grade (IS 1786)
              </label>
              <select
                value={steelGrade}
                onChange={(e) => setSteelGrade(e.target.value as SteelGradeCode)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="Fe 500D">Fe 500D (Super Ductile / Seismic Std)</option>
                <option value="Fe 550D">Fe 550D (High Tensile Heavy RCC)</option>
                <option value="Fe 500">Fe 500 (Standard Commercial)</option>
                <option value="Fe 415">Fe 415 (General Low-Rise)</option>
              </select>
            </div>
          </div>

          {activeEval.concrete.modeWarning && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{activeEval.concrete.modeWarning}</span>
            </div>
          )}

          {/* Dynamic Element Inputs */}
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
            <MemberDimensionInputs
              elementType={elementType}
              unitMode={unitMode}
              dimensions={dimensions}
              onChange={(patch) => setDimensions((d) => ({ ...d, ...patch }))}
            />

            <div>
              <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                Member Description / Tag (Optional — for BOQ Schedule)
              </label>
              <input
                type="text"
                value={memberCustomDesc}
                onChange={(e) => setMemberCustomDesc(e.target.value)}
                placeholder={`e.g. ${activeMemberMeta.name} (${floors.find((f) => f.id === activeFloorId)?.name || 'Ground Floor'})`}
                className="saas-input py-1.5 px-3 text-xs"
              />
            </div>
          </div>

          {/* Steel Percentage, Element Count, and Wastage */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300" title={activeMemberMeta.is456Note}>
                  Steel Ratio (%)
                </label>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono font-bold">
                  {(steelPercent * 78.5).toFixed(0)} kg/m³
                </span>
              </div>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="8.0"
                value={steelPercent || ''}
                onChange={(e) => setSteelPercent(Math.max(0.1, parseFloat(e.target.value) || 0))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">Number of Units</label>
              <input
                type="number"
                min="1"
                value={quantity || ''}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">Concrete Wastage</label>
              <select
                value={wastagePercent}
                onChange={(e) => setWastagePercent(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold focus:outline-none"
              >
                <option value={0}>0% (Net Vol)</option>
                <option value={3}>+3% (Precise RMC)</option>
                <option value={5}>+5% (Standard Site)</option>
                <option value={8}>+8% (Manual Mix)</option>
                <option value={10}>+10% (High Wastage)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">Steel Wastage</label>
              <select
                value={steelWastagePercent}
                onChange={(e) => setSteelWastagePercent(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold focus:outline-none"
              >
                <option value={0}>0% (Net)</option>
                <option value={2}>+2% (Pre-cut)</option>
                <option value={3}>+3% (Standard)</option>
                <option value={5}>+5% (Site Cut)</option>
              </select>
            </div>
          </div>

          {/* Unit Rates Config (Preserved) */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
              <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                Live Material Procurement Rates (₹)
              </label>
              <label className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAdmixture}
                  onChange={(e) => setIncludeAdmixture(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span>Include Admixture (₹{rates.admixtureLitre}/L)</span>
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <span className="text-[10px] text-zinc-500 block mb-0.5">Cement (₹/bag)</span>
                <input
                  type="number"
                  min="0"
                  value={prices.cement}
                  onChange={(e) => handlePriceChange('cement', parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-mono font-bold text-xs"
                />
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 block mb-0.5">Steel (₹/kg)</span>
                <input
                  type="number"
                  min="0"
                  value={prices.steel}
                  onChange={(e) => handlePriceChange('steel', parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-mono font-bold text-xs"
                />
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 block mb-0.5">Sand (₹/cu ft)</span>
                <input
                  type="number"
                  min="0"
                  value={prices.sand}
                  onChange={(e) => handlePriceChange('sand', parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-mono font-bold text-xs"
                />
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 block mb-0.5">Shuttering (₹/{shutteringRateUnit})</span>
                <input
                  type="number"
                  min="0"
                  value={rates.shutteringMaterialPerUnit}
                  onChange={(e) => handleRateSettingChange('shutteringMaterialPerUnit', parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-mono font-bold text-xs"
                />
              </div>
            </div>
          </div>

          {/* Add / Update Takeoff Button */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAddOrUpdateBOQ}
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>
                {editingBoqItemId
                  ? 'Save Updated Element to BOQ'
                  : `Add this Element to ${floors.find((f) => f.id === activeFloorId)?.name || 'BOQ'} Schedule`}
              </span>
            </button>
            {editingBoqItemId && (
              <button
                type="button"
                onClick={() => {
                  setEditingBoqItemId(null);
                  setMemberCustomDesc('');
                }}
                className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Right 5 Columns: Results & Output Breakdown (Preserved) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-950/40 dark:to-blue-950/20 border border-indigo-200 dark:border-indigo-800/80 shadow-sm space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {boqItems.length > 0 ? 'Active Element Direct Cost' : 'Total Estimated Cost'}
                </span>
                <div className="text-3xl font-black text-zinc-900 dark:text-white mt-1 font-mono tracking-tight">
                  ₹{activeEval.totalCost.toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5 font-mono">
                  Mat ₹{activeEval.materialCost.toLocaleString('en-IN')} • Lab ₹{activeEval.labourCost.toLocaleString('en-IN')} • Equip/Trans ₹{(activeEval.equipmentCost + activeEval.transportCost).toLocaleString('en-IN')}
                </div>
              </div>

              <CopyButton text={getBOQSummaryText} label="Copy" variant="primary" size="sm" />
            </div>

            {activeEval.totalCost > 0 && (() => {
              const tot = activeEval.totalCost;
              const matPct = Math.round((activeEval.materialCost / tot) * 100);
              const labPct = Math.round((activeEval.labourCost / tot) * 100);
              const eqPct = Math.max(0, 100 - matPct - labPct);
              return (
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full overflow-hidden flex bg-white/70 dark:bg-zinc-900/80 border border-indigo-200/60 dark:border-indigo-800/50">
                    <div style={{ width: `${matPct}%` }} className="bg-indigo-600" title={`Material: ${matPct}%`} />
                    <div style={{ width: `${labPct}%` }} className="bg-emerald-500" title={`Labour: ${labPct}%`} />
                    <div style={{ width: `${eqPct}%` }} className="bg-amber-500" title={`Equipment/Transport: ${eqPct}%`} />
                  </div>
                  <div className="flex justify-between text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />Material {matPct}%</span>
                    <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Labour {labPct}%</span>
                    <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />Equip {eqPct}%</span>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-indigo-100 dark:border-indigo-900/40">
                <span className="text-[10px] text-zinc-400 block font-semibold">Concrete Vol</span>
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 font-mono">
                  {activeEval.concrete.wetVolumeWithWastageM3} m³
                </span>
              </div>
              <div className="p-2 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-indigo-100 dark:border-indigo-900/40">
                <span className="text-[10px] text-zinc-400 block font-semibold">TMT Rebar</span>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                  {activeEval.steel.procurementSteelWeightKg.toLocaleString()} kg
                </span>
              </div>
              <div className="p-2 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-indigo-100 dark:border-indigo-900/40">
                <span className="text-[10px] text-zinc-400 block font-semibold">Shuttering</span>
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 font-mono">
                  {activeEval.shuttering.netContactAreaSqFt} sq.ft
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-800/60 flex justify-between items-center text-xs">
              <span className="text-zinc-500 font-medium flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-indigo-500" />
                <span>RMC Transit Mixers (6m³):</span>
              </span>
              <span className="font-bold text-indigo-700 dark:text-indigo-300 font-mono">
                {activeEval.concrete.rmcTrucks6m3} Trucks
              </span>
            </div>

            {/* Inline Formula Breakdown Toggle */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowFormulaDetails(!showFormulaDetails)}
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline"
              >
                <span>{showFormulaDetails ? 'Hide' : 'Show'} Inline Calculation Formulas</span>
                {showFormulaDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
              {showFormulaDetails && (
                <div className="mt-2 p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/80 text-[10px] font-mono text-zinc-600 dark:text-zinc-400 space-y-1">
                  <div>• Geometry: {activeEval.geometry.formulaNote}</div>
                  {activeEval.concrete.formulaSteps.map((s, i) => (
                    <div key={i}>• {s}</div>
                  ))}
                  <div>• Steel: {activeEval.geometry.rawWetVolumeM3} m³ × {steelPercent}% × 7850 = {activeEval.steel.rawSteelWeightKg} kg (+{steelWastagePercent}% = {activeEval.steel.procurementSteelWeightKg} kg)</div>
                  <div className="text-zinc-400 font-sans pt-1">{activeMemberMeta.is456Note}</div>
                </div>
              )}
            </div>
          </div>

          {/* Itemized Material Procurement Schedule Card (Preserved + Framed Icon Rows) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3 shadow-sm">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
              <h4 className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Box className="w-4 h-4 text-indigo-500" />
                <span>Material Procurement Schedule ({boqItems.length > 0 ? 'Active Element' : 'Project'})</span>
              </h4>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300">
                {mixGrade} • {steelGrade}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black inline-flex items-center justify-center shrink-0">C</span>
                  <span className="text-zinc-600 dark:text-zinc-300 font-semibold">OPC / PPC Cement (50kg)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                    {activeEval.concrete.cementBags} Bags
                  </span>
                  <span className="text-[10px] text-zinc-400 block">
                    {activeEval.concrete.cementTonnes} MT • ₹{(activeEval.concrete.cementBags * rates.cementBag).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black inline-flex items-center justify-center shrink-0">S</span>
                  <span className="text-zinc-600 dark:text-zinc-300 font-semibold">Fine Sand (River / M-Sand)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                    {activeEval.concrete.sandBrass} Brass
                  </span>
                  <span className="text-[10px] text-zinc-400 block">
                    {activeEval.concrete.sandM3} m³ ({activeEval.concrete.sandCuFt} cft) • ₹{Math.round(activeEval.concrete.sandCuFt * rates.sandCft).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 text-[10px] font-black inline-flex items-center justify-center shrink-0">A</span>
                  <span className="text-zinc-600 dark:text-zinc-300 font-semibold">Coarse Aggregate (10/20mm)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                    {activeEval.concrete.aggBrass} Brass
                  </span>
                  <span className="text-[10px] text-zinc-400 block">
                    {activeEval.concrete.aggM3} m³ ({activeEval.concrete.agg20mmTonnes}T 20mm + {activeEval.concrete.agg10mmTonnes}T 10mm)
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/25 border border-indigo-200/60 dark:border-indigo-800/40">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white text-[10px] font-black inline-flex items-center justify-center shrink-0">Fe</span>
                  <span className="text-zinc-700 dark:text-zinc-200 font-bold">TMT Steel Rebar ({steelGrade})</span>
                </div>
                <div className="text-right">
                  <span className="font-black text-indigo-600 dark:text-indigo-400 font-mono">
                    {activeEval.steel.procurementSteelWeightKg.toLocaleString()} kg
                  </span>
                  <span className="text-[10px] text-zinc-400 block">
                    {activeEval.steel.steelTonnes} MT ({activeEval.steel.steelQuintals} Q) • ₹{Math.round(activeEval.steel.procurementSteelWeightKg * rates.steelKg).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-black inline-flex items-center justify-center shrink-0">Sh</span>
                  <span className="text-zinc-600 dark:text-zinc-300 font-semibold">Formwork Shuttering Area</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                    {activeEval.shuttering.netContactAreaSqFt} sq.ft ({activeEval.shuttering.netContactAreaSqM} m²)
                  </span>
                  <span className="text-[10px] text-zinc-400 block">
                    ~{activeEval.shuttering.plywoodSheets32SqFt} Ply Sheets + {activeEval.shuttering.propsCount} Props
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between px-2 py-1.5 text-[11px] text-zinc-500">
                <span>GI Binding Wire &amp; Cover Blocks</span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300 font-semibold">
                  ~{activeEval.steel.bindingWireKg} kg wire • ~{activeEval.steel.coverBlocksCount} pcs
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Consolidated Project KPI Banner (when BOQ Schedule has elements) */}
      {boqItems.length > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-100">
              Consolidated Multi-Floor RCC Project ({boqItems.length} Elements • {floors.length} Floor{floors.length > 1 ? 's' : ''})
            </span>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-black font-mono">
                ₹{projectCostBreakdown.grandTotal.toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-indigo-100 font-mono">
                incl. {markups.overheadsPercent}% OH, {markups.contingencyPercent}% Cont &amp; {markups.gstPercent}% GST
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-[10px] text-indigo-100 block">Total Concrete</span>
              <span className="text-xs font-black font-mono">{consolidatedBOQ.totalConcreteM3} m³</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-[10px] text-indigo-100 block">TMT Rebar</span>
              <span className="text-xs font-black font-mono">{projectProcurement.steel.tonnes} MT</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-[10px] text-indigo-100 block">Shuttering</span>
              <span className="text-xs font-black font-mono">{consolidatedBOQ.totalShutteringSqM} m²</span>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Module Engineering Workspace Tabs */}
      <div className="space-y-4">
        <div className="p-1.5 rounded-2xl bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-1.5">
          {[
            { id: 'boq', label: 'Project BOQ Schedule', badge: `${boqItems.length}`, icon: FileText },
            { id: 'bbs', label: 'Detailed BBS Generator', badge: `${bbsRows.length}`, icon: Calculator },
            { id: 'mix_shutter', label: 'Concrete Mix & Shuttering Lab', badge: mixMode.toUpperCase(), icon: FlaskConical },
            { id: 'cost', label: 'Procurement & Cost Analysis', badge: `₹${Math.round(projectCostBreakdown.grandTotal / 1000)}k`, icon: Box },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeWorkspaceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveWorkspaceTab(tab.id as typeof activeWorkspaceTab)}
                className={`flex-1 min-w-[170px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
                  active
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-300 shadow-xs ring-1 ring-indigo-500/20'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-zinc-800/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                    : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500'
                }`}>
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {activeWorkspaceTab === 'boq' && (
          <ProjectBOQSchedulePanel
            floors={floors}
            items={boqItems}
            editingItemId={editingBoqItemId}
            onEditItem={handleEditBOQItem}
            onDuplicateItem={handleDuplicateBOQItem}
            onDeleteItem={(id) => setBoqItems((prev) => reindexBOQItems(prev.filter((i) => i.id !== id)))}
            onRecalculateItem={handleRecalculateBOQItem}
            onReorderItem={(id, dir) => setBoqItems((prev) => reorderBOQItem(prev, id, dir))}
            onRecalculateAll={handleRecalculateAllBOQ}
            onClearAll={() => {
              if (window.confirm('Clear all items from the RCC Project BOQ schedule?')) {
                setBoqItems([]);
              }
            }}
          />
        )}

        {activeWorkspaceTab === 'bbs' && (
          <BBSGeneratorPanel
            boqItems={boqItems}
            bbsRows={bbsRows}
            bbsSummary={bbsSummary}
            bbsWastagePercent={bbsWastagePercent}
            bindingWireKgPerMT={bindingWireKgPerMT}
            useBBSForProcurement={useBBSForProcurement}
            onToggleUseBBS={setUseBBSForProcurement}
            onWastageChange={setBbsWastagePercent}
            onBindingWireRateChange={setBindingWireKgPerMT}
            onAddRow={(r) => setBbsRows((prev) => [...prev, r])}
            onUpdateRow={(id, patch) =>
              setBbsRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
            }
            onDeleteRow={(id) => setBbsRows((prev) => prev.filter((r) => r.id !== id))}
            onClearRows={() => setBbsRows([])}
          />
        )}

        {activeWorkspaceTab === 'mix_shutter' && (
          <ConcreteAndShutteringLab
            mixGrade={mixGrade}
            mixMode={mixMode}
            designMix={designMix}
            concreteResult={projectConcreteResult}
            onMixGradeChange={handleMixGradeChange}
            onMixModeChange={setMixMode}
            onDesignMixChange={(patch) => setDesignMix((d) => ({ ...d, ...patch }))}
            shutteringMaterial={shutteringMaterial}
            shutteringRateUnit={shutteringRateUnit}
            shutteringReuseCycles={shutteringReuseCycles}
            shutteringWastagePercent={shutteringWastagePercent}
            shutteringResult={projectShutteringResult}
            rates={rates}
            onShutteringConfigChange={(patch) => {
              if (patch.materialType) setShutteringMaterial(patch.materialType);
              if (patch.rateUnit) setShutteringRateUnit(patch.rateUnit);
              if (patch.reuseCycles !== undefined) setShutteringReuseCycles(patch.reuseCycles);
              if (patch.wastagePercent !== undefined) setShutteringWastagePercent(patch.wastagePercent);
            }}
            onRateChange={handleRateSettingChange}
          />
        )}

        {activeWorkspaceTab === 'cost' && (
          <ProcurementAndCostPanel
            procurement={projectProcurement}
            costBreakdown={projectCostBreakdown}
            rates={rates}
            markups={markups}
            onRateChange={handleRateSettingChange}
            onMarkupChange={(patch) => setMarkups((m) => ({ ...m, ...patch }))}
          />
        )}
      </div>

      {/* Indian Standards Reference & Engineering Verification Disclaimer (Preserved + Expanded) */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
            <Layers className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
            Indian Standards Reference (IS 456, IS 10262, IS 1786, IS 2502, IS 13920, IS 383 &amp; IS 875)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/80 dark:border-zinc-800/80 space-y-2">
            <h4 className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-500" />
              <span>Minimum Clear Cover Requirements (IS 456:2000 Cl. 26.4)</span>
            </h4>
            <ul className="space-y-1 text-zinc-600 dark:text-zinc-400 list-disc list-inside">
              <li><strong className="text-zinc-800 dark:text-zinc-200">Slabs:</strong> 20 mm (or bar diameter)</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Beams:</strong> 25 mm</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Columns:</strong> 40 mm (40mm or bar diameter)</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Footings &amp; Rafts:</strong> 50 mm (60mm for pile caps per IS 2911)</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Retaining &amp; RCC Walls:</strong> 30 mm (35mm liquid tanks per IS 3370)</li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/80 dark:border-zinc-800/80 space-y-2">
            <h4 className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>Formwork Striking / De-Shuttering Times (IS 456:2000 Cl. 11.3)</span>
            </h4>
            <ul className="space-y-1 text-zinc-600 dark:text-zinc-400 list-disc list-inside">
              <li><strong className="text-zinc-800 dark:text-zinc-200">Beam sides, Columns, Walls:</strong> 16–24 hours</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Slab soffits (props left under):</strong> 3 days</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Beam soffits (props left under):</strong> 7 days</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Props under slabs (spans up to 4.5m):</strong> 7 days</li>
              <li><strong className="text-zinc-800 dark:text-zinc-200">Props under beams (spans over 6m):</strong> 21 days</li>
            </ul>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <strong>Preliminary Estimation vs Structural Design Notice:</strong>
            <p>
              This tool performs <strong>preliminary quantity estimation</strong> (concrete, formwork) and <strong>reinforcement quantity / BBS estimation</strong> (steel ratios and cutting lengths). Default member sizes and steel percentages do <strong>NOT</strong> establish a structurally safe design. Structural safety under dead/live/wind/seismic loads (IS 875, IS 1893, IS 13920), aggregate grading (IS 383), and mix designs (IS 10262) must be certified by a licensed structural engineer.
            </p>
          </div>
        </div>
      </div>

      {/* Historical Price Trend Graph (Preserved) */}
      <MaterialTrendGraph
        allowedMaterials={['concreteMix', 'steel', 'sand', 'aggregate', 'shuttering']}
        defaultMaterial="concreteMix"
        title="RCC Construction Materials Price Index (5-Year Trend)"
      />
    </div>
  );
}
