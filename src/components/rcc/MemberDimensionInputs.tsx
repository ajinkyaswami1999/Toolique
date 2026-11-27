import type { MemberDimensionsPayload } from '../../utils/rcc/boqCalculator';
import type { RCCElementType } from '../../utils/rcc/steelCalculator';
import type { UnitMode } from '../../utils/rcc/unitConverter';

interface MemberDimensionInputsProps {
  elementType: RCCElementType;
  unitMode: UnitMode;
  dimensions: MemberDimensionsPayload;
  onChange: (patch: Partial<MemberDimensionsPayload>) => void;
}

export default function MemberDimensionInputs({
  elementType,
  unitMode,
  dimensions,
  onChange,
}: MemberDimensionInputsProps) {
  const lenUnit = unitMode === 'metric' ? 'm' : 'ft';
  const secUnit = unitMode === 'metric' ? 'mm' : 'in';

  const inputClass =
    'w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none';

  const numField = (
    label: string,
    val: number | undefined,
    key: keyof MemberDimensionsPayload,
    step = '0.1',
    min = 0.01
  ) => (
    <div>
      <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1">
        {label}
      </label>
      <input
        type="number"
        step={step}
        min={min}
        value={val ?? ''}
        onChange={(e) =>
          onChange({
            [key]: Math.max(min, parseFloat(e.target.value) || 0),
          } as Partial<MemberDimensionsPayload>)
        }
        className={inputClass}
      />
    </div>
  );

  // 1. Slab, Circular Slab, Cantilever Slab, Custom Member
  if (elementType === 'slab' || elementType === 'cantilever_slab' || elementType === 'custom_member') {
    return (
      <div className="space-y-3">
        {elementType === 'custom_member' && (
          <div>
            <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Custom Member Name
            </label>
            <input
              type="text"
              value={dimensions.customLabel || ''}
              onChange={(e) => onChange({ customLabel: e.target.value })}
              placeholder="e.g. Lift Machine Room Slab / Porch Canopy"
              className={inputClass}
            />
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          {numField(`Length (${lenUnit})`, dimensions.length, 'length')}
          {numField(
            elementType === 'cantilever_slab' ? `Projection (${lenUnit})` : `Width (${lenUnit})`,
            dimensions.width,
            'width'
          )}
          {numField(`Thickness (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
        </div>
      </div>
    );
  }

  if (elementType === 'circular_slab') {
    return (
      <div className="grid grid-cols-2 gap-4">
        {numField(`Diameter (${lenUnit})`, dimensions.length, 'length')}
        {numField(`Thickness (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
      </div>
    );
  }

  // 2. Beams
  if (elementType === 'beam' || elementType === 'combined_beam' || elementType === 'cantilever_beam') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {numField(`Length (${lenUnit})`, dimensions.length, 'length')}
        {numField(`Width (${secUnit})`, dimensions.width, 'width', '1', 1)}
        {numField(
          elementType === 'cantilever_beam' ? `Root Depth (${secUnit})` : `Depth (${secUnit})`,
          dimensions.depthOrThick,
          'depthOrThick',
          '1',
          1
        )}
        {elementType === 'cantilever_beam'
          ? numField(`Tip Depth (${secUnit})`, dimensions.tipDepth ?? dimensions.depthOrThick, 'tipDepth', '1', 1)
          : numField(`Slab Deduct (${secUnit})`, dimensions.slabThicknessDeduct ?? 0, 'slabThicknessDeduct', '1', 0)}
      </div>
    );
  }

  // 3. Lintel & Chajja
  if (elementType === 'lintel_chajja') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {numField(`Lintel Length (${lenUnit})`, dimensions.length, 'length')}
        {numField(`Wall Width (${secUnit})`, dimensions.width, 'width', '1', 1)}
        {numField(`Lintel Depth (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
        {numField(`Chajja Proj (${secUnit})`, dimensions.chajjaProj ?? 600, 'chajjaProj', '1', 1)}
        {numField(`Chajja Thick (${secUnit})`, dimensions.chajjaThick ?? 75, 'chajjaThick', '1', 1)}
      </div>
    );
  }

  // 4. Columns
  if (elementType === 'column_rect') {
    return (
      <div className="grid grid-cols-3 gap-3">
        {numField(`Width (${secUnit})`, dimensions.width, 'width', '1', 1)}
        {numField(`Depth (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
        {numField(`Height (${lenUnit})`, dimensions.height, 'height')}
      </div>
    );
  }

  if (elementType === 'column_round') {
    return (
      <div className="grid grid-cols-2 gap-4">
        {numField(`Diameter (${secUnit})`, dimensions.diameter, 'diameter', '1', 1)}
        {numField(`Height (${lenUnit})`, dimensions.height, 'height')}
      </div>
    );
  }

  // 5. Foundations
  if (
    elementType === 'footing' ||
    elementType === 'combined_footing' ||
    elementType === 'strip_footing' ||
    elementType === 'pile_cap'
  ) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          {numField(`Length (${lenUnit})`, dimensions.length, 'length')}
          {numField(`Width (${lenUnit})`, dimensions.width, 'width')}
          {numField(`Pad Depth (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
        </div>
        {elementType === 'footing' && (
          <div className="grid grid-cols-3 gap-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/70">
            {numField(`Top Slope L (${lenUnit})`, dimensions.topLength ?? 0, 'topLength', '0.1', 0)}
            {numField(`Top Slope W (${lenUnit})`, dimensions.topWidth ?? 0, 'topWidth', '0.1', 0)}
            {numField(`Slope Ht (${secUnit})`, dimensions.slopeHeight ?? 0, 'slopeHeight', '1', 0)}
          </div>
        )}
      </div>
    );
  }

  if (elementType === 'stepped_footing') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          {numField(`Step 1 L (${lenUnit})`, dimensions.length, 'length')}
          {numField(`Step 1 W (${lenUnit})`, dimensions.width, 'width')}
          {numField(`Step 1 D (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {numField(`Step 2 L (${lenUnit})`, dimensions.step2Length ?? Number((dimensions.length * 0.65).toFixed(2)), 'step2Length')}
          {numField(`Step 2 W (${lenUnit})`, dimensions.step2Width ?? Number((dimensions.width * 0.65).toFixed(2)), 'step2Width')}
          {numField(`Step 2 D (${secUnit})`, dimensions.step2Depth ?? Math.round(dimensions.depthOrThick * 0.7), 'step2Depth', '1', 1)}
        </div>
      </div>
    );
  }

  if (elementType === 'raft_foundation') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          {numField(`Raft Length (${lenUnit})`, dimensions.length, 'length')}
          {numField(`Raft Width (${lenUnit})`, dimensions.width, 'width')}
          {numField(`Mat Thick (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
        </div>
        <div className="grid grid-cols-3 gap-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/70">
          {numField('Drop/Beam Ribs', dimensions.ribCount ?? 0, 'ribCount', '1', 0)}
          {numField(`Rib Width (${secUnit})`, dimensions.ribWidth ?? 0, 'ribWidth', '1', 0)}
          {numField(`Rib Extra D (${secUnit})`, dimensions.ribExtraDepth ?? 0, 'ribExtraDepth', '1', 0)}
        </div>
      </div>
    );
  }

  // 6. Walls
  if (elementType === 'retaining_wall' || elementType === 'rcc_wall' || elementType === 'compound_wall') {
    return (
      <div className="grid grid-cols-3 gap-3">
        {numField(`Length (${lenUnit})`, dimensions.length, 'length')}
        {numField(`Height (${lenUnit})`, dimensions.height, 'height')}
        {numField(`Thickness (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
      </div>
    );
  }

  // 7. Staircase
  if (elementType === 'stairs') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {numField(`Flight Width (${lenUnit})`, dimensions.width, 'width')}
        {numField('Step Count (Risers)', dimensions.stepsCount ?? 10, 'stepsCount', '1', 1)}
        {numField(`Tread (${secUnit})`, dimensions.tread ?? 250, 'tread', '1', 1)}
        {numField(`Riser (${secUnit})`, dimensions.riser ?? 150, 'riser', '1', 1)}
        {numField(`Waist Slab (${secUnit})`, dimensions.waistThick ?? 125, 'waistThick', '1', 1)}
        {numField(`Landing L (${lenUnit})`, dimensions.landingLength ?? 0, 'landingLength', '0.1', 0)}
      </div>
    );
  }

  // 8. Water Tank
  if (elementType === 'water_tank') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {numField(`Outer Length (${lenUnit})`, dimensions.length, 'length')}
          {numField(`Outer Width (${lenUnit})`, dimensions.width, 'width')}
          {numField(`Tank Height (${lenUnit})`, dimensions.tankHeight ?? 2.5, 'tankHeight')}
          {numField(`Wall Thick (${secUnit})`, dimensions.depthOrThick, 'depthOrThick', '1', 1)}
          {numField(`Base Slab (${secUnit})`, dimensions.tankBaseThick ?? 200, 'tankBaseThick', '1', 1)}
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={dimensions.includeTopSlab !== false}
                onChange={(e) => onChange({ includeTopSlab: e.target.checked })}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Include Top Cover Slab</span>
            </label>
          </div>
        </div>
      </div>
    );
  }

  // 9. Direct Volume
  return (
    <div>
      <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1">
        Concrete Volume ({unitMode === 'metric' ? 'm³' : 'cu.ft'})
      </label>
      <input
        type="number"
        step="0.1"
        min="0.1"
        value={dimensions.directVolume ?? ''}
        onChange={(e) => onChange({ directVolume: Math.max(0.1, parseFloat(e.target.value) || 0) })}
        className={inputClass}
      />
    </div>
  );
}
