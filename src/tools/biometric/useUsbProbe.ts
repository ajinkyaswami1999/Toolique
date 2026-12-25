import { useCallback, useState } from 'react';
import { biometricDevices, manufacturers } from '../../data/biometricDevices';
import type { BiometricDevice } from '../../types/biometric';
import { buildUsbVendorFilters, formatHexId, parseHexId } from '../../utils/rdservice/rdservice';

export interface UsbProbeResult {
  success: boolean;
  message: string;
  productName?: string;
  vendorId?: string;
  productId?: string;
  serialNumber?: string;
  manufacturerName?: string;
  /** False when the chosen USB device is from a different vendor than the selected device. */
  matchesSelected?: boolean;
}

interface UsbDeviceLike {
  productName?: string;
  manufacturerName?: string;
  serialNumber?: string;
  vendorId: number;
  productId: number;
}

interface UsbLike {
  requestDevice(opts: { filters: { vendorId: number }[] }): Promise<UsbDeviceLike>;
}

const USB_FILTERS = buildUsbVendorFilters(biometricDevices);

export function useUsbProbe(selected: BiometricDevice) {
  const [result, setResult] = useState<UsbProbeResult | null>(null);
  const [isProbing, setIsProbing] = useState(false);

  const probe = useCallback(async () => {
    const usb = typeof navigator !== 'undefined' ? (navigator as unknown as { usb?: UsbLike }).usb : undefined;
    if (!usb) {
      setResult({ success: false, message: 'This browser does not support WebUSB. Use Chrome or Edge on a desktop computer.' });
      return;
    }
    if (!window.isSecureContext) {
      setResult({ success: false, message: 'WebUSB only works on HTTPS pages.' });
      return;
    }

    setIsProbing(true);
    try {
      const dev = await usb.requestDevice({ filters: USB_FILTERS });
      const vendorDevice = biometricDevices.find((d) => parseHexId(d.vendorId) === dev.vendorId);
      const mfr = manufacturers.find((m) => m.id === vendorDevice?.manufacturerId);
      const matchesSelected = parseHexId(selected.vendorId) === dev.vendorId;
      const vendorName = mfr?.name ?? dev.manufacturerName ?? 'an unknown vendor';
      setResult({
        success: true,
        productName: dev.productName || 'USB device',
        vendorId: formatHexId(dev.vendorId),
        productId: formatHexId(dev.productId),
        serialNumber: dev.serialNumber,
        manufacturerName: vendorName,
        matchesSelected,
        message:
          `${dev.productName || 'A USB device'} from ${vendorName} is visible to the browser, so Windows has detected it. ` +
          'This does not test the RD Service.' +
          (matchesSelected ? '' : ` It is not from the selected manufacturer (${selected.vendorId ?? 'unknown vendor ID'}).`),
      });
    } catch (err) {
      const e = err as { name?: string; message?: string };
      setResult({
        success: false,
        message:
          e?.name === 'NotFoundError'
            ? 'No scanner was chosen. If the list was empty, connect the scanner to a rear USB port and try again.'
            : e?.message || 'Could not access USB devices.',
      });
    } finally {
      setIsProbing(false);
    }
  }, [selected]);

  const dismiss = useCallback(() => setResult(null), []);

  return { result, isProbing, probe, dismiss };
}

export type UsbProbe = ReturnType<typeof useUsbProbe>;
