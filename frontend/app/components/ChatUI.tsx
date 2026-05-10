"use client"

import { useState, useEffect, useRef } from "react"

export default function ChatUI({ 
  paperId, 
  isSidebarOpen, 
  setIsSidebarOpen,
  token,
  username,
  onLoginClick
}: { 
  paperId: string,
  isSidebarOpen: boolean,
  setIsSidebarOpen: (open: boolean) => void,
  token: string | null,
  username: string | null,
  onLoginClick: () => void
}) {
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  // When user switches papers, load chat history
  useEffect(() => {
    if (!paperId) {
      setMessages([])
      setHistory([])
      return
    }

    // If logged in, fetch history from the database
    if (token) {
      fetchHistoryFromDB(paperId)
    } else {
      // Guest mode: just clear the screen (no persistence)
      setMessages([])
      setHistory([])
    }
  }, [paperId, token])

  // Fetch chat history from the backend database
  async function fetchHistoryFromDB(pid: string) {
    try {
      const res = await fetch(`${API_URL}/history/${pid}`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        const msgs = data.history || []
        // Convert DB format to display format
        setMessages(msgs.map((m: any) => ({ role: m.role, text: m.content })))
        // Convert DB format to LLM history format
        setHistory(msgs.map((m: any) => ({ 
          role: m.role === "bot" ? "assistant" : m.role, 
          content: m.content 
        })))
      } else {
        setMessages([])
        setHistory([])
      }
    } catch (err) {
      setMessages([])
      setHistory([])
    }
  }

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  async function sendMessage() {
    // Prevent sending empty messages or requests without a valid paper selected
    if (!input || !paperId) return

    const userMsg = { role: "user", text: input }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setLoading(true)

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json"
      }
      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }

      const res = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          question: input,
          paper_id: paperId,
          history: history
        })
      })

      const data = await res.json()

      const botMsg = { role: "bot", text: data.answer }

      setMessages((prev) => [...prev, botMsg])

      const newHistory = [
        ...history,
        { role: "user", content: input },
        { role: "assistant", content: data.answer }
      ]

      setHistory(newHistory)

    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "I encountered an error connecting to the server. Please try again." }
      ])
    }

    setLoading(false)
  }

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden bg-white">

      {/* Header */}
      <div className="border-b border-slate-200 p-6 bg-white/80 backdrop-blur-md sticky top-0 z-10 flex items-center justify-center shadow-sm relative">
        
        {!isSidebarOpen && (
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="absolute left-6 p-2 text-slate-400 hover:text-[#1a365d] rounded-md hover:bg-slate-100 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}

        <div className="flex flex-col items-center">
          <h2 className="text-xl font-serif font-semibold text-slate-800">
            Document Analysis
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {paperId ? "Ready to answer questions about your manuscript." : "Please upload a paper to begin."}
          </p>
        </div>

        {/* Sign in button in the header (only when not logged in) */}
        {!token && (
          <button
            onClick={onLoginClick}
            className="absolute right-6 px-4 py-1.5 rounded-lg text-xs font-semibold text-[#1a365d] border border-[#1a365d]/30 hover:bg-[#1a365d] hover:text-white transition-all"
          >
            Sign in
          </button>
        )}

        {/* Show username badge when logged in */}
        {token && username && (
          <div className="absolute right-6 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-700">{username}</span>
          </div>
        )}
      </div>

      {/* Guest mode banner */}
      {!token && paperId && (
        <div className="bg-amber-50 border-b border-amber-100 px-6 py-2 flex items-center justify-center gap-2">
          <svg className="w-3.5 h-3.5 text-amber-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
          <p className="text-xs text-amber-700">
            Guest mode — your chat will not be saved. 
            <button onClick={onLoginClick} className="font-semibold underline ml-1 hover:text-amber-900">Sign in</button> to keep your history.
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-[#fdfcfb]">

        {messages.length === 0 && paperId && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
            <svg className="w-16 h-16 text-slate-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            <h3 className="text-lg font-serif text-slate-600">Start the conversation</h3>
            <p className="text-sm text-slate-500 max-w-sm mt-2">Ask a question about the methodology, findings, or specific details of the uploaded manuscript.</p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`
              max-w-[80%] rounded-2xl p-5 shadow-sm text-sm leading-relaxed
              ${msg.role === "user" 
                ? "bg-[#1a365d] text-white rounded-tr-sm" 
                : "bg-white border border-slate-200 text-slate-800 rounded-tl-sm"
              }
            `}>
              <div className="whitespace-pre-wrap">{msg.text}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 text-slate-500 rounded-2xl rounded-tl-sm p-5 shadow-sm flex items-center gap-2">
              <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-6 bg-white border-t border-slate-200 shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
        <div className="max-w-4xl mx-auto flex gap-4">
          <input
            className="flex-1 border border-slate-200 rounded-xl px-5 py-4 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1a365d]/20 focus:border-[#1a365d] transition-all shadow-inner"
            placeholder={
              paperId
                ? "Ask about the manuscript..."
                : "Upload a paper first..."
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            disabled={!paperId || loading}
          />

          <button
            onClick={sendMessage}
            disabled={!input || loading || !paperId}
            className={`px-8 rounded-xl text-sm font-medium transition-all flex items-center justify-center ${
              !input || loading || !paperId
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-[#1a365d] text-white hover:bg-[#12284b] hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
            }`}
          >
            Send
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-400 mt-3 uppercase tracking-widest">
          AI generated responses may contain inaccuracies. Please verify with the source manuscript.
        </p>
      </div>

    </div>
  )
}