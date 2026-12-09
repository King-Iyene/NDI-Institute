import { useRef, useState } from "react";
import { apiFetch, useAuth } from "../auth-context";
import { Paperclip, X, Loader2, FileText, Download } from "lucide-react";

export type UploadPurpose = "submission" | "forum" | "lesson";
export interface UploadedFile { path: string; name: string; size: number }

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

async function uploadFile(file: File, purpose: UploadPurpose, token: string): Promise<UploadedFile> {
  const target = await apiFetch("/files/upload-url", {
    method: "POST", token,
    body: JSON.stringify({ purpose, fileName: file.name, size: file.size, contentType: file.type }),
  });
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(target.supabaseUrl, target.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.storage.from(target.bucket).uploadToSignedUrl(target.path, target.token, file, { contentType: file.type || "application/octet-stream" });
  if (error) throw new Error(error.message || "The upload failed. Please try again.");
  return { path: target.path, name: target.fileName, size: file.size };
}

export function FileAttach({ purpose, value, onChange, disabled, label = "Attach a file" }: {
  purpose: UploadPurpose; value: UploadedFile | null; onChange: (f: UploadedFile | null) => void; disabled?: boolean; label?: string;
}) {
  const { token } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    if (file.size === 0) { setError("That file is empty."); return; }
    if (file.size > MAX_UPLOAD_BYTES) { setError(`That file is ${formatBytes(file.size)}. The limit is 25 MB.`); return; }
    setBusy(true);
    try { onChange(await uploadFile(file, purpose, token!)); }
    catch (err: any) { setError(err.message || "The upload failed. Please try again."); }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <input ref={input} type="file" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#d5dbd7] bg-[#fafbfa] px-3 py-2.5">
          <span className="flex min-w-0 items-center gap-2.5 text-[13.5px] text-[#0f1f18]">
            <FileText className="h-4 w-4 shrink-0 text-[#FF6A2B]" />
            <span className="truncate font-medium">{value.name}</span>
            <span className="shrink-0 text-[12px] text-[#8a968f]">{formatBytes(value.size)}</span>
          </span>
          <button type="button" onClick={() => onChange(null)} disabled={disabled} aria-label="Remove file" className="rounded-md p-1 text-[#8a968f] transition hover:bg-red-50 hover:text-red-600"><X className="h-4 w-4" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} disabled={busy || disabled}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#c5cdc8] bg-white px-3 py-3 text-[13.5px] font-medium text-[#34423b] transition hover:border-[#FF6A2B] hover:text-[#FF6A2B] disabled:opacity-60">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading...</> : <><Paperclip className="h-4 w-4" /> {label} <span className="font-normal text-[#8a968f]">(up to 25 MB)</span></>}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-[12.5px] text-red-600">{error}</p>}
    </div>
  );
}

export function FileLink({ path, name }: { path: string; name?: string | null }) {
  const { token } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function open() {
    setBusy(true); setError("");
    try {
      const { url } = await apiFetch(`/files/download-url?path=${encodeURIComponent(path)}`, { token: token! });
      const a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      document.body.appendChild(a); a.click(); a.remove();
    } catch (err: any) { setError(err.message || "Could not open the file."); }
    setBusy(false);
  }

  return (
    <span className="inline-flex flex-col">
      <button type="button" onClick={open} disabled={busy}
        className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#d5dbd7] bg-white px-3 py-1.5 text-[13px] font-medium text-[#0f1f18] transition hover:border-[#FF6A2B] hover:text-[#FF6A2B] disabled:opacity-60">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
        <span className="max-w-[260px] truncate">{name || "Download file"}</span>
      </button>
      {error && <span role="alert" className="mt-1 text-[12px] text-red-600">{error}</span>}
    </span>
  );
}
