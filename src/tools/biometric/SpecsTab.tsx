import { Cpu, Download, ExternalLink } from 'lucide-react';
import type { BiometricDevice, Manufacturer } from '../../types/biometric';
import { captureKind } from '../../utils/rdservice/rdservice';

export default function SpecsTab({ device, manufacturer }: { device: BiometricDevice; manufacturer: Manufacturer }) {
  const rows: [string, string, string?][] = [
    ['Certification:', `UIDAI ${device.certificationLevel}${device.stqcCertified ? ' & STQC certified' : ''}`],
    ['Modality:', device.modalityLabel],
    ['Sensor technology:', device.sensorTechnology],
    ['Resolution:', `${device.resolutionDpi} DPI`],
    [captureKind(device.modality) === 'iris' ? 'Capture distance:' : 'Platen size:', device.platenSize],
    ['Host interface:', device.interfaceType],
    ['Key protection:', device.certificationLevel === 'L1' ? 'Hardware (L1 Registered Device)' : 'Host software (L0 Registered Device)', 'text-emerald-600 dark:text-emerald-400'],
    ['Operating systems:', device.supportedOS.join(', ')],
    ['Typical RD Service ports:', device.defaultPorts.join(', '), 'font-mono'],
    ['USB vendor / product ID:', `${device.vendorId ?? 'n/a'} / ${device.productId ?? 'n/a'}`, 'font-mono'],
  ];
  const links = [
    { href: device.driverDownloadUrl, title: `${manufacturer.name} ${device.modelName} Windows driver`, note: 'USB drivers for Windows 10 and 11' },
    { href: device.rdServiceDownloadUrl, title: `${manufacturer.name} ${device.modelName} RD Service package`, note: `The local service this page talks to (ports ${device.defaultPorts.join(', ')})` },
    { href: device.documentationUrl, title: `${manufacturer.name} ${device.modelName} documentation`, note: 'Brochure and certification details' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-4.5 space-y-3 shadow-xs">
        <h3 className="text-xs sm:text-[13px] font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
          {manufacturer.name} {device.modelName} Specifications
        </h3>
        <dl className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400 divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map(([label, value, cls]) => (
            <div key={label} className="flex justify-between gap-2 py-1">
              <dt className="text-zinc-500">{label}</dt>
              <dd className={`font-semibold text-zinc-900 dark:text-zinc-200 text-right ${cls ?? ''}`}>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[10px] text-zinc-400">Catalog data. Use the diagnostics tab to see what your connected device actually reports.</p>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-4.5 space-y-3 shadow-xs">
        <h3 className="text-xs sm:text-[13px] font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
          Official Driver & RD Service Packages
        </h3>
        <p className="text-[11px] text-zinc-500 leading-relaxed">
          To test live hardware on Windows 10/11, install both the <strong>{device.modelName} driver</strong> and the <strong>RD Service</strong> from {manufacturer.name}.
        </p>
        <div className="space-y-2">
          {links.map((l) => (
            <a
              key={l.title}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 hover:border-emerald-500 transition-all text-xs"
            >
              <div>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 block">{l.title}</span>
                <span className="text-zinc-400 text-[10px]">{l.note}</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
            </a>
          ))}
        </div>
        <div className="p-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-[10px] text-zinc-600 dark:text-zinc-400">
          <strong>Tip for Windows 11:</strong> right-click driver installers and choose <em>&quot;Run as administrator&quot;</em> so the Windows service registers correctly.
        </div>
      </div>
    </div>
  );
}
