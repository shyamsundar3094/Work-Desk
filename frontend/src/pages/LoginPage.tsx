import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return toast.error('Enter email and password')
    setLoading(true)
    try {
      await login(email, password)
      toast.success('Welcome back!')
      navigate('/')
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg)' }}>
      {/* Background grid */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: 'linear-gradient(#22d3ee 1px, transparent 1px), linear-gradient(90deg, #22d3ee 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="font-display text-4xl font-bold bg-gradient-to-r from-[#22d3ee] to-[#8b5cf6] bg-clip-text text-transparent mb-2">
            WorkDesk
          </div>
          <p className="text-[#64748b] text-sm">IT Professional Suite</p>
        </div>

        {/* Card */}
        <div className="card p-8">
          <h2 className="text-xl font-bold text-white mb-1">Sign in</h2>
          <p className="text-sm text-[#64748b] mb-6">Enter your credentials to continue</p>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-[11px] font-semibold text-[#a0aec0] uppercase tracking-wide mb-1.5">
                Email address
              </label>
              <input
                type="email"
                className="form-input"
                placeholder="you@company.in"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="mb-6">
              <label className="block text-[11px] font-semibold text-[#a0aec0] uppercase tracking-wide mb-1.5">
                Password
              </label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <p className="text-[11px] text-[#64748b] mt-1.5">
                Members: use your date of birth in dd-mm-yy format
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full justify-center py-2.5"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#2a3347]">
            <p className="text-[11px] text-[#64748b] text-center">Demo credentials</p>
            <div className="mt-2 space-y-1.5">
              {[
                { label: 'Admin', email: 'admin@workdesk.in', pass: 'Admin@1234' },
                { label: 'Member (Ravi)', email: 'ravi@workdesk.in', pass: '15-05-92' },
              ].map(c => (
                <button
                  key={c.email}
                  className="w-full text-left px-3 py-2 rounded-lg bg-[#252d40] hover:bg-[#2a3347] transition-colors text-[11px]"
                  onClick={() => { setEmail(c.email); setPassword(c.pass) }}
                >
                  <span className="text-[#22d3ee] font-semibold">{c.label}</span>
                  <span className="text-[#64748b] ml-2">{c.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
