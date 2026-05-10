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
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  // Fetch history when paper changes
  useEffect(() => {
    if (paperId && token) {
      fetchHistoryFromDB()
    } else {
      setMessages([])
    }
  }, [paperId, token])

  async function fetchHistoryFromDB() {
    try {
      const res = await fetch(`${API_URL}/history/${paperId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      const data = await res.json()
      const msgs = data.history || []
      setMessages(msgs.map((m: any) => ({ 
        role: m.role, 
        text: m.content 
      })))
    } catch (err) {
      console.error("History fetch failed")
    }
  }

  async function sendMessage() {
    if (!input.trim() || !paperId) return
    
    const userMsg = input
    setInput("")
    setMessages(prev => [...prev, { role: "user", text: userMsg }])
    setLoading(true)

    try {
      const res = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: userMsg,
          paper_id: paperId,
          history: messages.map(m => ({ role: m.role, content: m.text })),
          token: token // Optional: server handles optional auth
        })
      })

      const data = await res.json()
      setMessages(prev => [...prev, { role: "bot", text: data.answer }])
    } catch (err) {
      setMessages(prev => [...prev, { role: "bot", text: "Error: Could not reach server." }])
    }
    setLoading(false)
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#fdfcfb] relative">
      
      {/* Top Navigation Bar */}
      <div className="h-16 border-b border-slate-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className={`p-2 text-slate-500 hover:bg-slate-50 rounded-lg transition-all ${isSidebarOpen ? 'lg:hidden' : 'flex'}`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
          </button>
          <div>
            <h2 className="text-sm font-semibold text-slate-800 tracking-tight">
              {paperId ? "Consultation Session" : "Welcome Assistant"}
            </h2>
            <div className="flex items-center gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${paperId ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                {paperId ? "Paper Loaded" : "Waiting for Upload"}
              </p>
            </div>
          </div>
        </div>

        {!token && (
          <button 
            onClick={onLoginClick}
            className="text-[10px] font-bold text-[#1a365d] bg-[#1a365d]/5 px-3 py-1.5 rounded-full hover:bg-[#1a365d]/10 transition-all uppercase tracking-wider"
          >
            Sign In
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 custom-scrollbar">
        {!paperId && messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-16 h-16 bg-[#1a365d]/5 rounded-2xl flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-[#1a365d]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h3 className="text-lg font-serif font-bold text-slate-800 mb-2">Ready to start?</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Upload a research paper from the sidebar to begin your AI-powered analysis.
            </p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
            <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 md:p-5 shadow-sm ${
              msg.role === "user" 
                ? "bg-[#1a365d] text-white rounded-tr-none" 
                : "bg-white border border-slate-100 text-slate-700 rounded-tl-none"
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start animate-pulse">
            <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none p-4 shadow-sm">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 md:p-6 bg-white border-t border-slate-100">
        <div className="max-w-4xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder={paperId ? "Ask a question about this paper..." : "Upload a paper first..."}
            disabled={!paperId || loading}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a365d]/10 focus:border-[#1a365d] transition-all disabled:opacity-50"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || loading || !paperId}
            className={`px-6 rounded-xl text-sm font-bold transition-all flex items-center justify-center ${
              !input.trim() || loading || !paperId
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-[#1a365d] text-white hover:bg-[#12284b] hover:shadow-lg active:scale-95"
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="text-center text-[9px] text-slate-400 mt-3 uppercase tracking-widest font-medium">
          Powered by Llama 3 & PGVector • Academic Research Mode
        </p>
      </div>

    </div>
  )
}