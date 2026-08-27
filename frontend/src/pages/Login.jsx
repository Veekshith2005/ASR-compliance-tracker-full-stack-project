import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('lead@team.com')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-asr-bg px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-asr-accent"></span>
            <span className="font-mono text-xs tracking-widest text-asr-sub uppercase">Formula Bharat · ASR</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-asr-text">Compliance Tracker</h1>
          <p className="text-asr-sub text-sm mt-1">Sign in to check scrutineering readiness.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-asr-panel border border-asr-line rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-asr-text outline-none focus:border-asr-brand focus:ring-2 focus:ring-asr-brand/20"
              placeholder="you@team.com"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-asr-text outline-none focus:border-asr-brand focus:ring-2 focus:ring-asr-brand/20"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-asr-danger text-sm">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-asr-brand hover:bg-asr-brand/90 disabled:opacity-50 text-white font-medium rounded-lg py-2.5 transition"
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <p className="text-xs text-asr-sub text-center pt-1">
            Seeded demo: <span className="font-mono">lead@team.com</span> / <span className="font-mono">changeme123</span>
          </p>
        </form>
      </div>
    </div>
  )
}
