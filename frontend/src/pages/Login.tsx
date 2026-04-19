import React, { useContext, useState } from 'react'
import { AuthContext } from '../auth/AuthContext'
import { useNavigate } from 'react-router-dom'

const Login: React.FC = () => {
  const { login } = useContext(AuthContext)
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const { ok, data } = await login({ email, password })
    if (ok) {
      navigate('/') // landing
    } else {
      setError(data?.message || 'Login failed')
    }
  }

  return (
    <div>
      <h2>Login</h2>
      <form className="auth-form" onSubmit={onSubmit}>
        <label>
          Email
          <input value={email} onChange={e => setEmail(e.target.value)} type="email" name="email" />
        </label>
        <label>
          Password
          <input value={password} onChange={e => setPassword(e.target.value)} type="password" name="password" />
        </label>
        <button type="submit">Sign in</button>
        {error && <div className="error">{error}</div>}
      </form>
    </div>
  )
}

export default Login
