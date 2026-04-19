import React, { useContext } from 'react'
import { AuthContext } from '../auth/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Protected(){
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()

  // client-side guard only (no API calls as requested)
  if (!user) {
    navigate('/login')
    return null
  }

  return (
    <div>
      <h2>Protected demo</h2>
      <p>Current user: {user ? JSON.stringify(user) : 'none'}</p>
      <p>This page is accessible because you are logged in (client-side check only).</p>
    </div>
  )
}
