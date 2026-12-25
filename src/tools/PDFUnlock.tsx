import { useState } from 'react';
import { FileText, Upload, Download, CheckCircle2, AlertCircle, Loader2, Unlock } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { pdfjs } from '../utils/pdfWorker';

export default function PDFUnlock() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [unlockedBlob, setUnlockedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;
    if (uploadedFile.type === 'application/pdf' || /\.pdf$/i.test(uploadedFile.name)) {
      setError(null);
      setFile(uploadedFile);
      setUnlockedBlob(null);
      setPassword('');
    } else {
      setError('Please select a PDF file (.pdf).');
    }
  };

  const handleUnlock = async () => {
    if (!file) return;

    setIsProcessing(true);
    setError(null);
    setProgressText('Verifying password...');

    try {
      const arrayBuffer = await file.arrayBuffer();

      // Open with pdf.js, which supports RC4 40/128-bit and AES-128/256 standard
      // security. Classify failures so the user gets an actionable message.
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer), password });
      let pdf: Awaited<typeof loadingTask.promise>;
      try {
        pdf = await loadingTask.promise;
      } catch (err: unknown) {
        const e = err as { name?: string; code?: number; message?: string };
        if (e?.name === 'PasswordException') {
          // code 1 = NEED_PASSWORD, code 2 = INCORRECT_PASSWORD
          throw new Error(
            e.code === 2 || password
              ? 'Incorrect password. Check for typos, Caps Lock and keyboard layout, then try again.'
              : 'This PDF requires an open password. Please enter it above.',
            { cause: err }
          );
        }
        if (e?.name === 'InvalidPDFException') {
          throw new Error('This file is not a valid PDF or is corrupted, so it cannot be opened.', { cause: err });
        }
        if (/encrypt|security handler|crypt/i.test(e?.message || '')) {
          throw new Error(
            'This PDF uses an encryption method that is not supported in the browser (e.g. certificate/public-key security or a custom security handler).',
            { cause: err }
          );
        }
        throw new Error(`Could not open this PDF: ${e?.message || 'unknown error'}.`, { cause: err });
      }

      const numPages = pdf.numPages;
      setProgressText(`Decrypting and rendering ${numPages} pages...`);

      // Re-compile PDF to unencrypted format page-by-page
      const unlockedPdfDoc = await PDFDocument.create();
      const TARGET_DPI = 200;
      const MAX_CANVAS_DIM = 4000; // keep canvas memory bounded for large-format sheets

      for (let i = 1; i <= numPages; i++) {
        setProgressText(`Processing page ${i} of ${numPages}...`);
        const page = await pdf.getPage(i);
        const baseViewport = page.getViewport({ scale: 1 });
        let scale = TARGET_DPI / 72;
        const largest = Math.max(baseViewport.width, baseViewport.height) * scale;
        if (largest > MAX_CANVAS_DIM) scale *= MAX_CANVAS_DIM / largest;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) throw new Error('Could not initialise a canvas to render the page.');

        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvasContext: context,
          viewport: viewport,
          canvas: canvas,
        }).promise;

        const imageBytes = await new Promise<ArrayBuffer>((resolve, reject) => {
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error(`Failed to encode page ${i}.`));
                return;
              }
              blob.arrayBuffer().then(resolve, reject);
            },
            'image/jpeg',
            0.92
          );
        });

        const pdfImage = await unlockedPdfDoc.embedJpg(imageBytes);
        // Keep the original physical page size (points), not the render size.
        const newPage = unlockedPdfDoc.addPage([baseViewport.width, baseViewport.height]);
        newPage.drawImage(pdfImage, {
          x: 0,
          y: 0,
          width: baseViewport.width,
          height: baseViewport.height,
        });

        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }

      setProgressText('Saving unlocked document...');
      const pdfBytes = await unlockedPdfDoc.save();
      await loadingTask.destroy();
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      setUnlockedBlob(blob);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An error occurred while unlocking the PDF.');
    } finally {
      setIsProcessing(false);
      setProgressText('');
    }
  };

  const handleDownload = () => {
    if (!unlockedBlob || !file) return;
    const url = URL.createObjectURL(unlockedBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${file.name.replace(/\.pdf$/i, '')}_unlocked.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 text-left">
      {/* Upload and password entry */}
      <div className="md:col-span-7 space-y-6">
        <div className="saas-card p-6">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-4">Select Encrypted PDF</h3>
          
          {!file ? (
            <div className="relative border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center hover:border-indigo-500/50 dark:hover:border-indigo-400/50 transition-colors">
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-10 h-10 mx-auto text-zinc-400 dark:text-zinc-650 mb-3" />
              <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">Click to upload or drag & drop PDF</p>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Single PDF file selection (.pdf)</p>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-red-500/10 text-red-600 dark:text-red-400 rounded-lg shrink-0">
                  <FileText className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate pr-4">{file.name}</p>
                  <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-semibold">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setFile(null); setUnlockedBlob(null); }}
                className="text-xs font-semibold text-red-500 hover:text-red-650 cursor-pointer"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {file && (
          <div className="saas-card p-6 space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">Credentials</h3>
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400">PDF Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setUnlockedBlob(null); }}
                placeholder="Enter password to unlock"
                className="saas-input py-2.5 font-mono"
              />
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Leave blank if the PDF opens without a password and only has editing/printing restrictions.
              </p>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-lg p-2.5">
              Pages are re-rendered as 200 DPI images in your browser, so the unlocked PDF&apos;s text is not selectable or
              searchable and links/forms are dropped. Only unlock documents you are authorised to access.
            </p>
          </div>
        )}
      </div>

      {/* Action panel */}
      <div className="md:col-span-5 space-y-6">
        <div className="saas-card p-6 text-center space-y-4">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white text-left">Actions</h3>

          <button
            onClick={handleUnlock}
            disabled={!file || isProcessing}
            className="w-full saas-button-primary py-3 flex items-center justify-center gap-2 font-bold cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                <span className="truncate">{progressText || 'Decrypting PDF...'}</span>
              </>
            ) : (
              <>
                <Unlock className="w-4.5 h-4.5" />
                <span>Decrypt & Unlock PDF</span>
              </>
            )}
          </button>

          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex gap-2.5 text-left">
              <AlertCircle className="w-4.5 h-4.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {unlockedBlob && (
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/15 text-left space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="text-xs font-bold">PDF Decrypted & Unlocked!</span>
              </div>
              <button
                onClick={handleDownload}
                className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold flex items-center justify-center gap-2 shadow-sm hover:bg-zinc-800 dark:hover:bg-zinc-100 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Unlocked PDF</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
