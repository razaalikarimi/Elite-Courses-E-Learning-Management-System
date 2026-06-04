import React, { useState, useEffect } from "react"
import { useDispatch, useSelector } from "react-redux"
import axios from "axios"
import { motion, AnimatePresence } from "framer-motion"
import AppShell from "../components/AppShell"
import { serverUrl } from "../App"
import { setDoubts, setActiveDoubt, updateDoubt } from "../redux/doubtSlice"

const statusConfig = {
  open:      { label: "Open",      color: "bg-blue-100 text-blue-700",   dot: "bg-blue-500"  },
  resolved:  { label: "Resolved",  color: "bg-green-100 text-green-700", dot: "bg-green-500" },
  escalated: { label: "Escalated", color: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
}

const MyDoubts = () => {
  const dispatch = useDispatch()
  const { doubts } = useSelector((state) => state.doubt)
  const { userData } = useSelector((state) => state.user)

  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("all")
  const [activeDoubt, setLocalActiveDoubt] = useState(null)
  const [followUpInput, setFollowUpInput] = useState("")
  const [replyLoading, setReplyLoading] = useState(false)

  useEffect(() => {
    fetchDoubts()
  }, [])

  const fetchDoubts = async () => {
    try {
      setLoading(true)
      const res = await axios.get(`${serverUrl}/api/doubt/mine`, { withCredentials: true })
      dispatch(setDoubts(res.data.doubts || []))
    } catch (err) {
      console.log(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchThread = async (doubtId) => {
    try {
      const res = await axios.get(`${serverUrl}/api/doubt/${doubtId}`, { withCredentials: true })
      setLocalActiveDoubt(res.data.doubt)
    } catch (err) {
      console.log(err)
    }
  }

  const handleFollowUp = async () => {
    if (!followUpInput.trim() || replyLoading) return
    try {
      setReplyLoading(true)
      const res = await axios.post(
        `${serverUrl}/api/doubt/${activeDoubt._id}/reply`,
        { message: followUpInput.trim() },
        { withCredentials: true }
      )
      setLocalActiveDoubt(res.data.doubt)
      dispatch(updateDoubt(res.data.doubt))
      setFollowUpInput("")
    } catch (err) {
      console.log(err)
    } finally {
      setReplyLoading(false)
    }
  }

  const handleEscalate = async () => {
    try {
      const res = await axios.post(
        `${serverUrl}/api/doubt/${activeDoubt._id}/escalate`,
        {},
        { withCredentials: true }
      )
      setLocalActiveDoubt(res.data.doubt)
      dispatch(updateDoubt(res.data.doubt))
    } catch (err) {
      console.log(err)
    }
  }

  const handleFeedback = async (type) => {
    if (!activeDoubt || activeDoubt.feedback) return
    try {
      await axios.post(
        `${serverUrl}/api/doubt/${activeDoubt._id}/feedback`,
        { feedback: type },
        { withCredentials: true }
      )
      setLocalActiveDoubt((prev) => ({ ...prev, feedback: type }))
    } catch (err) {
      console.log(err)
    }
  }

  const filtered = filter === "all" ? doubts : doubts.filter((d) => d.status === filter)

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">My Doubts</h1>
            <p className="text-slate-500 text-sm mt-1">All your AI-assisted learning conversations</p>
          </div>
          <div className="flex items-center gap-2 bg-white border border-slate-100 rounded-2xl p-1 shadow-sm">
            {["all", "open", "resolved", "escalated"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all capitalize ${
                  filter === f ? "bg-slate-900 text-white shadow" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left — Doubt List */}
          <div className="space-y-3">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 bg-white rounded-2xl border border-slate-100 animate-pulse" />
              ))
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <span className="text-5xl mb-4">💬</span>
                <p className="text-slate-600 font-bold">No doubts found</p>
                <p className="text-slate-400 text-sm mt-1">
                  {filter === "all" ? "Open the chat widget to ask your first doubt!" : `No ${filter} doubts.`}
                </p>
              </div>
            ) : (
              filtered.map((doubt) => (
                <motion.button
                  key={doubt._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => fetchThread(doubt._id)}
                  className={`w-full text-left p-5 rounded-2xl border transition-all hover:shadow-md group ${
                    activeDoubt?._id === doubt._id
                      ? "bg-violet-50 border-violet-200 shadow-md"
                      : "bg-white border-slate-100 hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className={`font-bold text-sm line-clamp-2 group-hover:text-violet-700 transition-colors ${
                      activeDoubt?._id === doubt._id ? "text-violet-700" : "text-slate-800"
                    }`}>
                      {doubt.title}
                    </p>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className={`w-1.5 h-1.5 rounded-full ${statusConfig[doubt.status]?.dot}`} />
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusConfig[doubt.status]?.color}`}>
                        {statusConfig[doubt.status]?.label}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-2">
                    {doubt.courseId && (
                      <span className="text-xs text-slate-400">📚 {doubt.courseId.title}</span>
                    )}
                    <span className="text-xs text-slate-400">
                      {doubt.replies?.length || 0} messages
                    </span>
                    <span className="text-xs text-slate-400 ml-auto">
                      {new Date(doubt.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                </motion.button>
              ))
            )}
          </div>

          {/* Right — Thread View */}
          <div className="sticky top-24">
            {!activeDoubt ? (
              <div className="h-[500px] bg-white rounded-3xl border border-slate-100 flex flex-col items-center justify-center gap-4 text-center p-8">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
                  style={{ background: "linear-gradient(135deg, #ede9fe, #e0e7ff)" }}>
                  💬
                </div>
                <p className="text-slate-600 font-bold">Select a doubt to view thread</p>
                <p className="text-slate-400 text-sm">Click any doubt from the list to see the full conversation</p>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-100 flex flex-col overflow-hidden" style={{ height: "580px" }}>
                {/* Thread Header */}
                <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between flex-shrink-0">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-900 text-sm truncate">{activeDoubt.title}</p>
                    {activeDoubt.courseId && (
                      <p className="text-xs text-slate-400 mt-0.5">📚 {activeDoubt.courseId.title}</p>
                    )}
                  </div>
                  <span className={`text-[10px] font-bold px-3 py-1 rounded-full ml-3 flex-shrink-0 ${statusConfig[activeDoubt.status]?.color}`}>
                    {statusConfig[activeDoubt.status]?.label}
                  </span>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {activeDoubt.replies?.map((reply, i) => (
                    <div
                      key={i}
                      className={`flex flex-col gap-1 ${
                        reply.authorRole === "student" ? "items-end" : reply.authorRole === "educator" ? "items-center" : "items-start"
                      }`}
                    >
                      {reply.authorRole !== "student" && (
                        <span className="text-[10px] font-bold text-slate-400 px-1">
                          {reply.authorRole === "ai" ? "🤖 AI Tutor" : `🎓 ${reply.authorName} (Mentor)`}
                        </span>
                      )}
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          reply.authorRole === "student"
                            ? "bg-slate-900 text-white rounded-tr-sm"
                            : reply.authorRole === "educator"
                            ? "bg-amber-50 border border-amber-200 text-amber-900"
                            : "bg-gradient-to-br from-violet-50 to-indigo-50 text-slate-800 border border-violet-100 rounded-tl-sm"
                        }`}
                      >
                        {reply.message}
                      </div>
                      <span className="text-[9px] text-slate-300 px-1">
                        {new Date(reply.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))}

                  {replyLoading && (
                    <div className="flex items-start">
                      <div className="bg-violet-50 border border-violet-100 rounded-2xl rounded-tl-sm px-4 py-3">
                        <div className="flex gap-1">
                          {[0, 150, 300].map((delay, i) => (
                            <span key={i} className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Feedback */}
                  {activeDoubt.replies?.length > 1 && activeDoubt.replies[activeDoubt.replies.length - 1]?.authorRole === "ai" && activeDoubt.status !== "escalated" && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-xs text-slate-400">Was this helpful?</span>
                      <button
                        onClick={() => handleFeedback("helpful")}
                        className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-all ${activeDoubt.feedback === "helpful" ? "bg-green-100 text-green-700" : "bg-slate-50 text-slate-400 hover:bg-green-50 hover:text-green-600"}`}
                      >👍 Yes</button>
                      <button
                        onClick={() => handleFeedback("not_helpful")}
                        className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-all ${activeDoubt.feedback === "not_helpful" ? "bg-red-100 text-red-700" : "bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-600"}`}
                      >👎 No</button>
                      {activeDoubt.feedback === "not_helpful" && (
                        <button
                          onClick={handleEscalate}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 transition-all ml-1"
                        >⚡ Escalate to Mentor</button>
                      )}
                    </div>
                  )}
                </div>

                {/* Follow-up Input */}
                {activeDoubt.status !== "escalated" ? (
                  <div className="p-4 border-t border-slate-50 flex gap-3 flex-shrink-0">
                    <input
                      value={followUpInput}
                      onChange={(e) => setFollowUpInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleFollowUp())}
                      placeholder="Ask a follow-up question..."
                      className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-violet-400 transition-all"
                    />
                    <button
                      onClick={handleFollowUp}
                      disabled={!followUpInput.trim() || replyLoading}
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-white disabled:opacity-50 flex-shrink-0 transition-all"
                      style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}
                    >
                      {replyLoading ? (
                        <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : "↑"}
                    </button>
                  </div>
                ) : (
                  <div className="p-4 border-t border-slate-50 flex-shrink-0">
                    <p className="text-center text-xs text-amber-600 font-bold bg-amber-50 py-3 rounded-xl">
                      ⚡ This doubt has been escalated — waiting for mentor reply
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}

export default MyDoubts
