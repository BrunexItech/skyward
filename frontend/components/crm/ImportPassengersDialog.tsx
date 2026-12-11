"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileSpreadsheet, UploadCloud, X } from "lucide-react";
import toast from "react-hot-toast";
import { crmApi } from "@/lib/api";

const TEMPLATE_CSV =
  "name,email,phone,preferred_route,loyalty_tier,stage,nationality,tags\n" +
  "Jane Mwangi,jane@example.com,+254712345678,Nairobi - Mombasa,silver,lead,Kenyan,corporate;frequent\n";

type ImportResult = {
  total_rows: number;
  created: number;
  skipped_duplicates: number;
  errors: { row: number; reason: string }[];
};

export function ImportPassengersDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);

  const importMutation = useMutation({
    mutationFn: () => {
      setProgress(0);
      setProcessing(false);
      return crmApi.importPassengers(file as File, (pct) => {
        setProgress(pct);
        if (pct >= 100) setProcessing(true);
      });
    },
    onSuccess: (data) => {
      setResult(data);
      setProcessing(false);
      qc.invalidateQueries({ queryKey: ["passengers"] });
      qc.invalidateQueries({ queryKey: ["crm-stats"] });
      toast.success(`Imported ${data.created} passenger${data.created === 1 ? "" : "s"}`);
    },
    onError: (err: any) => {
      setProcessing(false);
      toast.error(err.message || "Import failed");
    },
  });

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "skyward-passengers-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setProgress(0);
    setProcessing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-8" onClick={onClose}>
      <div className="sw-card relative w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 text-[color:var(--sw-muted)] hover:text-white">
          <X size={16} />
        </button>

        <div className="flex items-center gap-2.5">
          <span className="sw-icon-chip size-9">
            <FileSpreadsheet size={16} />
          </span>
          <div>
            <h3 className="text-[0.95rem] font-semibold">Import passengers from CSV</h3>
            <p className="text-[12px] text-[color:var(--sw-muted)]">Bring in an existing list instead of adding people one at a time</p>
          </div>
        </div>

        <button onClick={downloadTemplate} className="mt-4 text-[12.5px] font-medium text-[color:var(--sw-red)] hover:underline">
          Download a CSV template
        </button>
        <p className="mt-1 text-[11.5px] text-[color:var(--sw-muted)]">Only a name column is required — everything else is optional.</p>

        <div className="mt-4">
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          {file ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-4 py-3">
              <div className="flex items-center gap-2 text-[13px] text-emerald-300">
                <CheckCircle2 size={16} className="shrink-0" />
                <span className="truncate font-medium">{file.name}</span>
                <span className="shrink-0 text-emerald-300/70">({(file.size / 1024).toFixed(0)} KB)</span>
              </div>
              {!importMutation.isPending && (
                <button type="button" onClick={() => setFile(null)} className="shrink-0 text-emerald-300/70 hover:text-emerald-200">
                  <X size={15} />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/15 py-5 text-[13px] font-medium text-[color:var(--sw-muted)] transition-colors hover:border-[color:var(--sw-red)]/40 hover:text-[color:var(--sw-text)]"
            >
              <UploadCloud size={16} /> Choose a CSV file
            </button>
          )}
        </div>

        {importMutation.isPending && (
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[color:var(--sw-red)] transition-all"
                style={{ width: `${processing ? 100 : progress}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11.5px] text-[color:var(--sw-muted)]">
              {processing ? "Processing rows…" : `Uploading… ${progress}%`}
            </p>
          </div>
        )}

        {result && (
          <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.02] p-3 text-[12.5px]">
            <p>
              <strong>{result.created}</strong> created · <strong>{result.skipped_duplicates}</strong> duplicates skipped ·{" "}
              <strong>{result.errors.length}</strong> row error{result.errors.length === 1 ? "" : "s"} (of {result.total_rows} rows)
            </p>
            {result.errors.length > 0 && (
              <ul className="mt-2 max-h-28 space-y-0.5 overflow-y-auto text-[11.5px] text-[color:var(--sw-muted)]">
                {result.errors.map((e, i) => (
                  <li key={i}>Row {e.row}: {e.reason}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2">
          <button
            className="sw-btn-primary"
            onClick={() => importMutation.mutate()}
            disabled={!file || importMutation.isPending}
          >
            {importMutation.isPending ? "Importing…" : "Import"}
          </button>
          {(file || result) && (
            <button className="sw-btn-secondary" onClick={reset}>
              {result ? "Import another file" : "Clear"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
