"use client"

import { useState, useEffect } from "react"
import Sidebar from "./components/Sidebar"
import ChatUI from "./components/ChatUI"
import AuthModal from "./components/AuthModal"

export type Paper = { id: string; name: string }

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export default function Home() {
  const [paperId, setPaperId] = useState("")
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [papers, setPapers] = useState<Paper[]>([])
  const [isClient, setIsClient] = useState(false)

  // Auth state
  const [token, setToken] = useState<string | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [showAuthModal, setShowAuthModal] = useState(false)

  // On mount: check if user was previously logged in (token saved in localStorage)
  useEffect(() => {
    setIsClient(true)
    const savedToken = localStorage.getItem("auth_token")
    const savedUsername = localStorage.getItem("auth_username")
    if (savedToken && savedUsername) {
      setToken(savedToken)
      setUsername(savedUsername)
    } else {
      // Show the login popup for new visitors (like ChatGPT)
      setShowAuthModal(true)
    }
  }, [])

  // When the user is logged in, fetch their papers from the backend database
  useEffect(() => {
    if (token) {
      fetchPapersFromDB()
    }
  }, [token])

  // Fetch papers from the real database (replaces localStorage for logged-in users)
  async function fetchPapersFromDB() {
    try {
      const res = await fetch(`${API_URL}/papers`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setPapers(data)
      }
    } catch (err) {
      console.error("Failed to fetch papers:", err)
    }
  }

  // When login succeeds
  function handleAuthSuccess(newToken: string, newUsername: string) {
    setToken(newToken)
    setUsername(newUsername)
    localStorage.setItem("auth_token", newToken)
    localStorage.setItem("auth_username", newUsername)
    setShowAuthModal(false)
  }

  // Logout
  function handleLogout() {
    setToken(null)
    setUsername(null)
    setPapers([])
    setPaperId("")
    localStorage.removeItem("auth_token")
    localStorage.removeItem("auth_username")
    setShowAuthModal(true)
  }

  // When a file is uploaded successfully
  function handleUploadSuccess(id: string, name: string) {
    setPaperId(id)
    // If logged in, re-fetch papers from the database to stay in sync
    if (token) {
      fetchPapersFromDB()
    } else {
      // Guest mode: just track locally in state (will vanish on refresh)
      setPapers(prev => {
        if (prev.some(p => p.id === id)) return prev
        return [{ id, name }, ...prev]
      })
    }
  }

  return (
    <div className="flex h-screen bg-[#fdfcfb] text-slate-800 font-sans selection:bg-[#1a365d] selection:text-white overflow-hidden">
      
      {/* Auth Modal Popup */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      )}

      <Sidebar
        activePaperId={paperId}
        setPaperId={setPaperId}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        papers={papers}
        onUploadSuccess={handleUploadSuccess}
        token={token}
        username={username}
        onLogout={handleLogout}
        onLoginClick={() => setShowAuthModal(true)}
      />
      <ChatUI
        paperId={paperId}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        token={token}
        username={username}
        onLoginClick={() => setShowAuthModal(true)}
      />
    </div>
  )
}