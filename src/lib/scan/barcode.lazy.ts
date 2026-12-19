// The barcode decoder is large, so only load this module with `await import()`.
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// Serve the decoder ourselves: the default is a CDN, which fails offline and leaks usage.
prepareZXingModule({
	overrides: {
		locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path)
	}
});

/** The text of every boarding-pass style barcode in an image. */
export async function readBarcodeText(image: Blob | ImageData): Promise<string[]> {
	const results = await readBarcodes(image, {
		formats: ['PDF417', 'Aztec', 'QRCode', 'DataMatrix'],
		tryHarder: true
	});
	return results.map((result) => result.text);
}
