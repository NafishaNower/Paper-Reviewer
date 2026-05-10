"use client"

import UploadBox from "./UploadBox"
import { Paper } from "../page"

export default function Sidebar({ 
  activePaperId,
  setPaperId, 
  isOpen, 
  setIsOpen,
  papers,
  onUploadSuccess,
  token,
  username,
  onLogout,
  onLoginClick
}: { 
  activePaperId: string,
  setPaperId: (id: string) => void,
  isOpen: boolean,
  setIsOpen: (open: boolean) => void,
  papers: Paper[],
  onUploadSuccess: (id: string, name: string) => void,
  token: string | null,
  username: string | null,
  onLogout: () => void,
  onLoginClick: () => void
}) {
  return (
    <>
      {/* Mobile Overlay - Darkens the chat when sidebar is open on mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div className={`fixed lg:static inset-y-0 left-0 transition-all duration-300 ease-in-out border-slate-200 bg-[#f8f9fa] shadow-2xl lg:shadow-none z-40 flex flex-col ${isOpen ? 'w-[300px] p-6 border-r opacity-100 translate-x-0' : 'w-0 p-0 border-r-0 opacity-0 -translate-x-full lg:translate-x-0 overflow-hidden'}`}>

        <div className="w-[252px] flex flex-col h-full">
          
          {/* Branding & Close Button */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-xl font-serif font-bold text-[#1a365d] tracking-tight">Paper Reviewer</h1>
              <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-widest">AI Research Assistant</p>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-2 text-slate-400 hover:text-[#1a365d] rounded-md hover:bg-slate-200 transition-colors lg:hidden"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="border border-dashed border-slate-300 rounded-xl p-5 text-center bg-white shadow-sm transition-all hover:shadow-md mb-8">
            <p className="text-sm font-medium text-slate-700 mb-3">Deposit Manuscript</p>
            <UploadBox onUploadSuccess={onUploadSuccess} token={token} />
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <p className="text-[10px] font-bold text-slate-400 mb-3 uppercase tracking-widest">
              Active Papers
            </p>

            <div className="flex flex-col gap-2">
              {papers.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No papers uploaded yet.</p>
              ) : (
                papers.map((paper) => (
                  <div 
                    key={paper.id}
                    onClick={() => {
                      setPaperId(paper.id);
                      if (window.innerWidth < 1024) setIsOpen(false); // Close sidebar on mobile after selecting
                    }}
                    className={`border rounded-lg p-3 cursor-pointer transition-all ${
                      activePaperId === paper.id 
                        ? "border-[#1a365d] bg-[#1a365d]/5 shadow-sm" 
                        : "border-slate-200 bg-white hover:border-[#1a365d] hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        <svg className={`w-4 h-4 ${activePaperId === paper.id ? "text-[#1a365d]" : "text-slate-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="overflow-hidden">
                        <p className={`text-xs font-semibold truncate ${activePaperId === paper.id ? "text-[#1a365d]" : "text-slate-700"}`} title={paper.name}>
                          {paper.name}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* User section at the bottom */}
          <div className="mt-4 pt-4 border-t border-slate-200">
            {token && username ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#1a365d] flex items-center justify-center text-white text-[10px] font-bold uppercase">
                    {username.charAt(0)}
                  </div>
                  <div className="overflow-hidden w-28">
                    <p className="text-xs font-semibold text-slate-700 truncate">{username}</p>
                    <p className="text-[9px] text-emerald-500 font-medium uppercase tracking-tighter">Verified User</p>
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  className="p-2 text-slate-400 hover:text-red-500 rounded-md hover:bg-red-50 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                onClick={onLoginClick}
                className="w-full py-2.5 rounded-lg text-xs font-semibold text-[#1a365d] bg-[#1a365d]/5 hover:bg-[#1a365d]/10 transition-all border border-[#1a365d]/20"
              >
                Sign in to save work
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}