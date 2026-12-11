import { useEffect, useMemo } from "react";
import { X, Download } from "lucide-react";
import type { jsPDF } from "jspdf";

export interface PdfPreview {
  doc: jsPDF;
  filename: string;
}

export function PdfPreviewModal({
  preview,
  onClose,
}: {
  preview: PdfPreview | null;
  onClose: () => void;
}) {
  const url = useMemo(() => {
    if (!preview) return null;
    return URL.createObjectURL(preview.doc.output("blob"));
  }, [preview]);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  if (!preview || !url) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-forest-950/60 p-4">
      <div className="flex h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-forest-900/10 px-5 py-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-forest-950">Review before downloading</h2>
            <p className="text-xs text-ink-500">{preview.filename}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => preview.doc.save(preview.filename)}
              className="flex items-center gap-1.5 rounded-full bg-forest-900 px-4 py-2 text-xs font-medium text-cream transition-colors hover:bg-forest-800"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg p-2 text-ink-500 hover:bg-forest-900/6"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <iframe src={url} title={preview.filename} className="flex-1 bg-forest-900/5" />
      </div>
    </div>
  );
}
