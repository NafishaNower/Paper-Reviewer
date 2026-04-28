"use client"

import { useState } from "react"

export default function ChatBox() {
  const [question, setQuestion] = useState("")
  const [answer, setAnswer] = useState("")

  async function askQuestion() {
    const res = await fetch("http://127.0.0.1:8000/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ question })
    })

    const data = await res.json()
    setAnswer(data.answer)
  }

  return (
    <div>
      <h3>Ask Question</h3>

      <input
        style={{ width: "100%" }}
        placeholder="Ask about the paper"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
      />

      <button onClick={askQuestion}>
        Ask
      </button>

      <p>{answer}</p>
    </div>
  )
}