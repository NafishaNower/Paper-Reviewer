"use client"

import { useState, useEffect } from "react"

export default function UploadBox({ onUploadSuccess, token }: { onUploadSuccess: (id: string, name: string) => void, token: string | null }) {
  const [file, setFile] = useState<File | null>(null)
  const [msg, setMsg] = useState("")
  const [loading, setLoading] = useState(false)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  // Reset the upload box when the user changes (login/logout)
  useEffect(() => {
    setFile(null)
    setMsg("")
  }, [token])

  async function uploadFile() {
    if (!file) return

    setLoading(true)
    setMsg("")

    const formData = new FormData()
    formData.append("file", file)

    try {
      const headers: Record<string, string> = {}
      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }

      const res = await fetch(`${API_URL}/upload`, {
        method: "POST",
        headers,
        body: formData,
      })

      if (!res.ok) throw new Error("Upload failed")

      const data = await res.json()

      setMsg(data.message)

      // Store the returned paper fingerprint ID globally so the ChatUI knows which paper to talk to
      if (data.paper_id) {
        onUploadSuccess(data.paper_id, data.filename || file.name)
        setFile(null)  // Reset the upload box for the next file
        setMsg("")
      }

    } catch (err) {
      setMsg("Upload failed. Check backend.")
    }

    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-3">

      <div className="relative">
        <input
          type="file"
          id="file-upload"
          className="hidden"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null)
            setMsg("")
          }}
          accept=".pdf"
        />
        <label
          htmlFor="file-upload"
          className="cursor-pointer block w-full text-xs py-2 px-3 border border-slate-200 rounded-md bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors truncate"
        >
          {file ? file.name : "Choose a PDF file..."}
        </label>
      </div>

      <button
        onClick={uploadFile}
        disabled={!file || loading}
        className={`py-2 px-4 rounded-md text-sm font-medium transition-all ${
          !file || loading
            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
            : "bg-[#1a365d] text-white hover:bg-[#12284b] hover:shadow-md"
        }`}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Uploading...
          </span>
        ) : (
          "Upload Manuscript"
        )}
      </button>

      {msg && (
        <p className={`text-xs mt-1 ${msg.includes("failed") ? "text-red-500" : "text-emerald-600"}`}>
          {msg}
        </p>
      )}

    </div>
  )
}