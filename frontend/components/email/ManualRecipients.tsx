"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FileSpreadsheet, UploadCloud, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import { emailApi } from "@/lib/api";

export type ManualRecipient = { name: string | null; email: string };

const LINE_RE = /^(.*?)(?:,\s*|\s+<|\s*:\s*)?([^\s,<>]+@[^\s,<>]+\.[^\s,<>]+)>?\s*$/;

function parseTypedLines(text: string): ManualRecipient[] {
  const out: ManualRecipient[] = [];
  const seen = new Set<string>();
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(LINE_RE);
    if (!match) continue;
    const email = match[2].toLowerCase();
    if (seen.has(email)) continue;
    seen.add(email);
    const name = match[1].trim().replace(/^["']|["']$/g, "") || null;
    out.push({ name, email });
  }
  return out;
}

export function ManualRecipients({ recipients, onChange }: { recipients: ManualRecipient[]; onChange: (r: ManualRecipient[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");

  const importCsv = useMutation({
    mutationFn: (file: File) => emailApi.parseRecipientsCsv(file),
    onSuccess: (data) => {
      const existing = new Set(recipients.map((r) => r.email));
      const added = data.recipients.filter((r) => !existing.has(r.email));
      onChange([...recipients, ...added]);
      if (data.errors.length) {
        toast.error(`${added.length} added, ${data.errors.length} row(s) skipped`);
      } else {
        toast.success(`${added.length} recipient(s) added from CSV`);
      }
      if (fileRef.current) fileRef.current.value = "";
    },
    onError: (err: any) => toast.error(err.message || "Could not parse CSV"),
  });

  const addTyped = () => {
    const parsed = parseTypedLines(typed);
    if (!parsed.length) {
      toast.error("No valid emails found — one per line");
      return;
    }
    const existing = new Set(recipients.map((r) => r.email));
    const added = parsed.filter((r) => !existing.has(r.email));
    onChange([...recipients, ...added]);
    setTyped("");
    toast.success(`${added.length} recipient(s) added`);
  };

  const remove = (email: string) => onChange(recipients.filter((r) => r.email !== email));

  return (
    <div className="sw-card p-5">
      <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
        <Users size={16} className="text-[color:var(--sw-red)]" /> Who gets this
      </h3>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        One-off recipients — they don't need to already be in the CRM.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="sw-label">Upload a CSV (name, email columns)</label>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && importCsv.mutate(e.target.files[0])} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={importCsv.isPending}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/15 py-5 text-[13px] font-medium text-[color:var(--sw-muted)] transition-colors hover:border-[color:var(--sw-red)]/40 hover:text-[color:var(--sw-text)]"
          >
            <FileSpreadsheet size={16} /> {importCsv.isPending ? "Importing…" : "Choose a CSV file"}
          </button>
        </div>
        <div>
          <label className="sw-label">Or type/paste emails (one per line)</label>
          <textarea
            className="sw-input min-h-[80px]"
            placeholder={"Jane Mwangi, jane@example.com\njohn@example.com"}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          <button type="button" className="sw-btn-secondary mt-2 flex items-center gap-1.5" onClick={addTyped} disabled={!typed.trim()}>
            <UploadCloud size={14} /> Add to list
          </button>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div className="flex items-center justify-between text-[13px]">
          <span><span className="font-semibold">{recipients.length}</span> <span className="text-[color:var(--sw-muted)]">recipient(s) ready</span></span>
        </div>
        {recipients.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-[color:var(--sw-red)]">No recipients yet. Upload a CSV or type some emails above.</p>
        ) : (
          <div className="mt-3 max-h-48 divide-y divide-white/10 overflow-y-auto">
            {recipients.map((r) => (
              <div key={r.email} className="flex items-center justify-between py-1.5 text-[12.5px]">
                <span className="truncate">{r.name || r.email}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[color:var(--sw-muted)]">{r.email}</span>
                  <button type="button" onClick={() => remove(r.email)} className="text-[color:var(--sw-muted)] hover:text-[color:var(--sw-red)]">
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
