"use client"

import { useState, useEffect, useRef } from "react"

export default function ChatUI({ 
  paperId, 
  isSidebarOpen, 
  setIsSidebarOpen 
}: { 
  paperId: string,
  isSidebarOpen: boolean,
  setIsSidebarOpen: (open: boolean) => void
}) {
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  // Load the chat history from local storage when the user selects a different paper
  useEffect(() => {
    if (!paperId) {
      setMessages([])
      setHistory([])
      return
    }

    const savedChat = localStorage.getItem(`chat_${paperId}`)
    if (savedChat) {
      try {
        const parsed = JSON.parse(savedChat)
        setMessages(parsed.messages || [])
        setHistory(parsed.history || [])
      } catch (e) {
        setMessages([])
        setHistory([])
      }
    } else {
      setMessages([])
      setHistory([])
    }
  }, [paperId])

  // Save chat to local storage whenever messages update
  useEffect(() => {
    if (isClient && paperId && messages.length > 0) {
      localStorage.setItem(`chat_${paperId}`, JSON.stringify({ messages, history }))
    }
  }, [messages, history, paperId, isClient])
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
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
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
      </div>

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