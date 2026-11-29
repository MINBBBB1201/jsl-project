"use client"

import { useRef, useState } from "react"
import { Download, FileSpreadsheet, Loader2, Upload } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { API_BASE_URL } from "@/lib/api"
import { getApiErrorMessage } from "@/lib/api-error"
import { authHeaders } from "@/lib/auth"

/**
 * "엑셀 업로드" 버튼 + 다이얼로그 (POST /api/shipments/import).
 *
 * 순서: 양식 내려받기 → 파일 고르기 → 검사(dryRun) → 등록.
 * 서버가 전부 아니면 전무로 처리하므로, 검사에서 오류가 나오면 등록 버튼을 열지
 * 않고 오류 행만 보여 준다. 검사를 통과한 같은 파일만 등록한다.
 * 권한(admin·operations)은 서버가 막고, 버튼 노출 여부는 호출부가 정한다.
 */

interface RowError {
  row: number
  field?: string
  message: string
}

interface ImportSummary {
  dryRun: boolean
  total: number
  created: number
  skipped: { row: number; trackingNumber: string; reason: string }[]
}

type Checked =
  | { kind: "ok"; summary: ImportSummary }
  | { kind: "invalid"; message: string; errors: RowError[] }

async function postImport(file: File, dryRun: boolean) {
  const body = new FormData()
  body.append("file", file)
  const res = await fetch(
    `${API_BASE_URL}/api/shipments/import${dryRun ? "?dryRun=true" : ""}`,
    { method: "POST", headers: authHeaders(), body }
  )
  const json = await res.json().catch(() => null)
  return { res, json }
}

export function ShipmentImportDialog({ onImported }: { onImported: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [checked, setChecked] = useState<Checked | null>(null)
  const [busy, setBusy] = useState<"template" | "check" | "save" | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reset = () => {
    setFile(null)
    setChecked(null)
    setError(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  const downloadTemplate = async () => {
    setBusy("template")
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/shipments/import/template`, {
        headers: authHeaders(),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => null)
        throw new Error(getApiErrorMessage(json, `양식을 받지 못했습니다. (HTTP ${res.status})`))
      }
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement("a")
      a.href = url
      a.download = "jsl-shipment-template.xlsx"
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : "양식을 받지 못했습니다.")
    } finally {
      setBusy(null)
    }
  }

  const check = async (picked: File) => {
    setBusy("check")
    setError(null)
    setChecked(null)
    try {
      const { res, json } = await postImport(picked, true)
      if (res.status === 422) {
        setChecked({ kind: "invalid", message: json?.error ?? "오류가 있습니다.", errors: json?.errors ?? [] })
      } else if (!res.ok || !json?.success) {
        throw new Error(getApiErrorMessage(json, `검사하지 못했습니다. (HTTP ${res.status})`))
      } else {
        setChecked({ kind: "ok", summary: json.data })
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "검사하지 못했습니다.")
    } finally {
      setBusy(null)
    }
  }

  const save = async () => {
    if (!file) return
    setBusy("save")
    setError(null)
    try {
      const { res, json } = await postImport(file, false)
      if (!res.ok || !json?.success) {
        throw new Error(getApiErrorMessage(json, `등록하지 못했습니다. (HTTP ${res.status})`))
      }
      const summary = json.data as ImportSummary
      toast.success(
        `${summary.created}건 등록${summary.skipped.length ? ` · ${summary.skipped.length}건은 이미 있어 건너뜀` : ""}`
      )
      onImported()
      setOpen(false)
      reset()
    } catch (e) {
      setError(e instanceof Error ? e.message : "등록하지 못했습니다.")
    } finally {
      setBusy(null)
    }
  }

  const summary = checked?.kind === "ok" ? checked.summary : null
  const newCount = summary ? summary.total - summary.skipped.length : 0

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy === "save") return
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="cursor-pointer">
          <Upload className="size-3.5" />
          <span className="max-sm:sr-only">엑셀 업로드</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="[word-break:keep-all] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>화물 엑셀 업로드</DialogTitle>
          <DialogDescription>
            JSL 양식(xlsx)만 받습니다. 한 행이라도 오류가 있으면 아무것도 저장하지 않으니, 먼저
            검사한 뒤 등록하세요. 이미 등록된 운송장번호는 건너뜁니다.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={downloadTemplate}
              disabled={busy !== null}
              className="cursor-pointer"
            >
              {busy === "template" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              양식 내려받기
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={busy !== null}
              className="cursor-pointer"
            >
              <FileSpreadsheet className="size-3.5" />
              파일 선택
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null
                setFile(picked)
                if (picked) void check(picked)
              }}
            />
          </div>

          {file && (
            <p className="text-muted-foreground truncate">
              {file.name} · {Math.max(1, Math.round(file.size / 1024))}KB
              {busy === "check" && " · 검사 중…"}
            </p>
          )}

          {summary && (
            <p>
              {summary.total}행 검사 통과. 새로 등록 {newCount}건
              {summary.skipped.length > 0 && `, 이미 있는 번호 ${summary.skipped.length}건은 건너뜁니다`}.
            </p>
          )}

          {checked?.kind === "invalid" && (
            <div className="space-y-2">
              <p className="text-destructive">{checked.message} 파일을 고친 뒤 다시 선택하세요.</p>
              <div className="max-h-56 overflow-y-auto border-t">
                <table className="w-full text-left text-xs">
                  <thead className="text-muted-foreground">
                    <tr className="border-b">
                      <th className="py-1.5 pr-3 font-normal">행</th>
                      <th className="py-1.5 pr-3 font-normal">열</th>
                      <th className="py-1.5 font-normal">사유</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checked.errors.map((err, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="py-1.5 pr-3 tabular-nums">{err.row}</td>
                        <td className="py-1.5 pr-3 whitespace-nowrap">{err.field ?? "—"}</td>
                        <td className="py-1.5">{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {error && <p className="text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button
            onClick={save}
            disabled={!summary || newCount === 0 || busy !== null}
            className="cursor-pointer"
          >
            {busy === "save" && <Loader2 className="size-3.5 animate-spin" />}
            {newCount > 0 ? `${newCount}건 등록` : "등록"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
