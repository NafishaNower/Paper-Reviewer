"use client"

import { useState } from "react"

export default function AuthModal({
  onClose,
  onAuthSuccess
}: {
  onClose: () => void,
  onAuthSuccess: (token: string, username: string) => void
}) {
  const [isLogin, setIsLogin] = useState(true) // Toggle between Login and Register
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState("")

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccessMsg("")
    setLoading(true)

    const endpoint = isLogin ? "/login" : "/register"

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.detail || "Something went wrong")
        setLoading(false)
        return
      }

      if (isLogin) {
        // Login success — pass the token and username up to the parent
        onAuthSuccess(data.access_token, data.username)
      } else {
        // Register success — switch to login mode
        setSuccessMsg("Account created! You can now log in.")
        setIsLogin(true)
        setPassword("")
      }

    } catch (err) {
      setError("Cannot connect to server. Is the backend running?")
    }

    setLoading(false)
  }

  return (
    // Dark overlay behind the modal
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">

      {/* The modal card */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in">

        {/* Top decorative strip */}
        <div className="bg-gradient-to-r from-[#1a365d] to-[#2a4a7f] p-6 text-center">
          <h2 className="text-2xl font-serif font-bold text-white tracking-tight">
            Paper Reviewer
          </h2>
          <p className="text-blue-200 text-xs mt-1 uppercase tracking-widest">
            AI Research Assistant
          </p>
        </div>

        {/* Benefits banner */}
        <div className="bg-[#f0f4ff] border-b border-blue-100 px-6 py-4">
          <p className="text-xs font-semibold text-[#1a365d] mb-2">Why sign in?</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <svg className="w-3.5 h-3.5 text-emerald-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
              Save chat history
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <svg className="w-3.5 h-3.5 text-emerald-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
              Paper library
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <svg className="w-3.5 h-3.5 text-emerald-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
              Resume anytime
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <svg className="w-3.5 h-3.5 text-emerald-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
              Multi-device sync
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1a365d]/20 focus:border-[#1a365d] transition-all"
              placeholder="Enter your username"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1a365d]/20 focus:border-[#1a365d] transition-all"
              placeholder="Enter your password"
              required
            />
          </div>

          {error && (
            <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
          )}

          {successMsg && (
            <p className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">{successMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg text-sm font-semibold transition-all ${
              loading
                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                : "bg-[#1a365d] text-white hover:bg-[#12284b] hover:shadow-lg"
            }`}
          >
            {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
          </button>

          <p className="text-center text-xs text-slate-500">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setError(""); setSuccessMsg("") }}
              className="text-[#1a365d] font-semibold hover:underline"
            >
              {isLogin ? "Sign up" : "Sign in"}
            </button>
          </p>

        </form>

        {/* Skip / Continue as guest */}
        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all border border-dashed border-slate-200"
          >
            Continue as Guest (chat will not be saved)
          </button>
        </div>

      </div>
    </div>
  )
}
