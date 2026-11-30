// Reads a QR code from a picture on the device. The image never leaves the phone. Uses the browser's
// BarcodeDetector where it exists, otherwise the barcode-detector polyfill, loaded only now. Its
// WebAssembly file is served from this site (the default would fetch it from a CDN).
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

interface Detector {
  detect(image: ImageBitmapSource): Promise<{ rawValue: string }[]>;
}

async function detector(): Promise<Detector> {
  const native = (globalThis as { BarcodeDetector?: { new (o: object): Detector; getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
  if (native && (await native.getSupportedFormats?.())?.includes('qr_code')) return new native({ formats: ['qr_code'] });
  const mod = await import('barcode-detector/ponyfill');
  mod.setZXingModuleOverrides({ locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) });
  return new mod.BarcodeDetector({ formats: ['qr_code'] });
}

export async function readQr(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file);
  try {
    const found = await (await detector()).detect(bitmap);
    return found[0]?.rawValue?.trim() || null;
  } finally {
    bitmap.close();
  }
}
