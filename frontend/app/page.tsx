"use client"

import { useState, useEffect } from "react"
import Sidebar from "./components/Sidebar"
import ChatUI from "./components/ChatUI"

export type Paper = { id: string; name: string }

export default function Home() {
  const [paperId, setPaperId] = useState("")
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [papers, setPapers] = useState<Paper[]>([])
  const [isClient, setIsClient] = useState(false)

  // Load papers from local storage on mount
  useEffect(() => {
    setIsClient(true)
    const saved = localStorage.getItem("uploaded_papers")
    if (saved) {
      try {
        setPapers(JSON.parse(saved))
      } catch (e) {}
    }
  }, [])

  // Save papers to local storage when changed
  useEffect(() => {
    if (isClient) {
      localStorage.setItem("uploaded_papers", JSON.stringify(papers))
    }
  }, [papers, isClient])

  function handleUploadSuccess(id: string, name: string) {
    setPaperId(id)
    setPapers(prev => {
      // Avoid duplicates
      if (prev.some(p => p.id === id)) return prev
      return [{ id, name }, ...prev] 
    })
  }

  return (
    <div className="flex h-screen bg-[#fdfcfb] text-slate-800 font-sans selection:bg-[#1a365d] selection:text-white overflow-hidden">
      <Sidebar 
        activePaperId={paperId}
        setPaperId={setPaperId} 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen} 
        papers={papers}
        onUploadSuccess={handleUploadSuccess}
      />
      <ChatUI paperId={paperId} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
    </div>
  )
}