import { CITY_PRESETS, type LocationState } from './locations';
import { NumField, SelectField } from './ArchUI';

/** City preset picker + latitude / longitude / UTC offset inputs. */
export default function LocationFields({ value, onChange }: { value: LocationState; onChange: (v: LocationState) => void }) {
  const pick = (id: string) => {
    const c = CITY_PRESETS.find((p) => p.id === id);
    if (c) onChange({ city: id, lat: String(c.lat), lon: String(c.lon), tz: String(c.tz) });
    else onChange({ ...value, city: 'custom' });
  };
  const edit = (patch: Partial<LocationState>) => onChange({ ...value, ...patch, city: 'custom' });
  return (
    <div className="space-y-3">
      <SelectField
        label="Location preset"
        value={value.city}
        onChange={pick}
        options={[...CITY_PRESETS.map((c) => ({ value: c.id, label: c.label })), { value: 'custom', label: 'Custom coordinates' }]}
      />
      <div className="grid grid-cols-3 gap-3">
        <NumField label="Latitude" unit="° N+" value={value.lat} onChange={(v) => edit({ lat: v })} />
        <NumField label="Longitude" unit="° E+" value={value.lon} onChange={(v) => edit({ lon: v })} />
        <NumField label="UTC offset" unit="h" value={value.tz} onChange={(v) => edit({ tz: v })} hint="India = 5.5. No DST applied." />
      </div>
    </div>
  );
}
