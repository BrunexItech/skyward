"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookUser, FileSpreadsheet, Plus, Trash2, UploadCloud, X } from "lucide-react";
import toast from "react-hot-toast";
import { phoneBookApi } from "@/lib/api";
import { Spinner, SpinnerBlock } from "@/components/ui/Spinner";

function CreatePhoneBookForm({ onCreated }: { onCreated: (id: string) => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const create = useMutation({
    mutationFn: () => phoneBookApi.create({ name, description: description || undefined }),
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: ["phone-books"] });
      setName("");
      setDescription("");
      toast.success("Phone book created");
      onCreated(row.id);
    },
    onError: (e: any) => toast.error(e.message || "Could not create phone book"),
  });

  return (
    <div className="sw-card p-4">
      <div className="flex flex-wrap items-end gap-2.5">
        <div className="min-w-[160px] flex-1">
          <label className="sw-label">New phone book name</label>
          <input className="sw-input" placeholder="e.g. VIP flyers" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="min-w-[160px] flex-1">
          <label className="sw-label">Description (optional)</label>
          <input className="sw-input" placeholder="e.g. Loaded from the 2025 gala guest list" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <button className="sw-btn-primary flex items-center gap-1.5" disabled={!name.trim() || create.isPending} onClick={() => create.mutate()}>
          <Plus size={14} /> Create
        </button>
      </div>
    </div>
  );
}

function PhoneBookDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bulkText, setBulkText] = useState("");

  const { data: book, isLoading } = useQuery({ queryKey: ["phone-book", id], queryFn: () => phoneBookApi.get(id) });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["phone-book", id] });
    qc.invalidateQueries({ queryKey: ["phone-books"] });
  };

  const [singleName, setSingleName] = useState("");
  const [singlePhone, setSinglePhone] = useState("");

  const addSingle = useMutation({
    mutationFn: () => phoneBookApi.addContacts(id, [{ phone: singlePhone.trim(), name: singleName.trim() || undefined }]),
    onSuccess: (result) => {
      refresh();
      if (result.added > 0) {
        setSingleName("");
        setSinglePhone("");
        toast.success("Contact added");
      } else {
        toast.error(result.skipped_invalid > 0 ? "That doesn't look like a valid phone number" : "Already in this phone book");
      }
    },
    onError: (e: any) => toast.error(e.message || "Could not add contact"),
  });

  const addBulk = useMutation({
    mutationFn: () => {
      const contacts = bulkText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [phone, ...rest] = line.split(",");
          return { phone: phone.trim(), name: rest.join(",").trim() || undefined };
        });
      return phoneBookApi.addContacts(id, contacts);
    },
    onSuccess: (result) => {
      refresh();
      setBulkText("");
      toast.success(`${result.added} added · ${result.skipped_duplicates} duplicates · ${result.skipped_invalid} invalid numbers`);
    },
    onError: (e: any) => toast.error(e.message || "Could not add contacts"),
  });

  const importCsv = useMutation({
    mutationFn: (file: File) => phoneBookApi.importCsv(id, file),
    onSuccess: (result) => {
      refresh();
      toast.success(`${result.added} added · ${result.skipped_duplicates} duplicates · ${result.errors.length} row errors`);
    },
    onError: (e: any) => toast.error(e.message || "Import failed"),
    onSettled: () => {
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
  });

  const removeContact = useMutation({
    mutationFn: (contactId: string) => phoneBookApi.removeContact(id, contactId),
    onSuccess: refresh,
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onClick={onClose}>
      <div className="flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-white/10 bg-[color:var(--sw-card)] p-7" onClick={(e) => e.stopPropagation()}>
        {isLoading || !book ? (
          <SpinnerBlock label="Loading phone book…" />
        ) : (
          <>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-[1.15rem] font-bold">{book.name}</h2>
                {book.description && <p className="mt-0.5 text-[12.5px] text-[color:var(--sw-muted)]">{book.description}</p>}
                <p className="mt-1 text-[12px] text-[color:var(--sw-muted)]">{book.contact_count} contact{book.contact_count === 1 ? "" : "s"}</p>
              </div>
              <button onClick={onClose} className="sw-btn-secondary p-2!"><X size={16} /></button>
            </div>

            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
              <label className="sw-label">Add a contact</label>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[140px] flex-1">
                  <input className="sw-input" placeholder="Name" value={singleName} onChange={(e) => setSingleName(e.target.value)} />
                </div>
                <div className="min-w-[140px] flex-1">
                  <input className="sw-input" placeholder="Phone number" value={singlePhone} onChange={(e) => setSinglePhone(e.target.value)} />
                </div>
                <button
                  className="sw-btn-primary flex items-center gap-1.5"
                  disabled={!singlePhone.trim() || addSingle.isPending}
                  onClick={() => addSingle.mutate()}
                >
                  {addSingle.isPending ? <Spinner size="sm" /> : <Plus size={14} />} Add
                </button>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
              <label className="sw-label">Or add several at once (one per line: phone, name)</label>
              <textarea
                className="sw-input min-h-[80px]"
                placeholder={"+254712345678, Jane Mwangi\n+254798765432"}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button className="sw-btn-primary" disabled={!bulkText.trim() || addBulk.isPending} onClick={() => addBulk.mutate()}>
                  {addBulk.isPending ? "Adding…" : "Add contacts"}
                </button>
                <span className="text-[11.5px] text-[color:var(--sw-muted)]">or</span>
                <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importCsv.mutate(f); }} />
                <button
                  className="sw-btn-secondary flex items-center gap-1.5"
                  disabled={importCsv.isPending}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {importCsv.isPending ? <Spinner size="sm" /> : <FileSpreadsheet size={14} />} Import CSV
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 divide-y divide-white/[0.06]">
              {book.contacts.length === 0 && (
                <p className="py-6 text-center text-[13px] text-[color:var(--sw-muted)]">No contacts yet — add some above.</p>
              )}
              {book.contacts.map((c: any) => (
                <div key={c.id} className="flex items-center justify-between py-2.5 text-[13px]">
                  <div>
                    <div className="font-medium">{c.name || "Unnamed"}</div>
                    <div className="text-[12px] text-[color:var(--sw-muted)]">{c.phone}</div>
                  </div>
                  <button onClick={() => removeContact.mutate(c.id)} className="text-[color:var(--sw-muted)] hover:text-[color:var(--sw-red)]">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function PhoneBookManager() {
  const qc = useQueryClient();
  const { data: books, isLoading } = useQuery({ queryKey: ["phone-books"], queryFn: phoneBookApi.list });
  const [openId, setOpenId] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: (id: string) => phoneBookApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["phone-books"] });
      toast.success("Phone book deleted");
    },
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <BookUser size={20} className="text-[color:var(--sw-red)]" /> Phone Book
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Saved contact lists, kept separately from the CRM — add them to a WhatsApp campaign as an alternative to a CRM segment.
        </p>
      </div>

      <CreatePhoneBookForm onCreated={setOpenId} />

      {isLoading ? (
        <SpinnerBlock label="Loading phone books…" />
      ) : !books?.length ? (
        <div className="sw-card p-8 text-center text-[13px] text-[color:var(--sw-muted)]">
          No phone books yet. Create one above, then add contacts manually or import a CSV.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((b: any) => (
            <div key={b.id} className="sw-card sw-card-interactive cursor-pointer p-4" onClick={() => setOpenId(b.id)}>
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-semibold">{b.name}</div>
                  {b.description && <div className="truncate text-[11.5px] text-[color:var(--sw-muted)]">{b.description}</div>}
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); if (confirm(`Delete "${b.name}"? This removes all its contacts.`)) remove.mutate(b.id); }}
                  className="shrink-0 text-[color:var(--sw-muted)] hover:text-[color:var(--sw-red)]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="mt-3 text-[13px] font-bold text-[color:var(--sw-red)]">{b.contact_count}</div>
              <div className="text-[10.5px] text-[color:var(--sw-muted)]">contact{b.contact_count === 1 ? "" : "s"}</div>
            </div>
          ))}
        </div>
      )}

      {openId && <PhoneBookDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
