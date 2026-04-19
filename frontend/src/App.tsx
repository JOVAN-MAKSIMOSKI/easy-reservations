import React from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Protected from './pages/Protected'
import Landing from './pages/Landing'
import { useContext } from 'react'
import { AuthContext } from './auth/AuthContext'

export default function App(){
  const { user, logout } = useContext(AuthContext)
  return (
    <div className="app">
      <nav>
        <Link to="/">Home</Link> | <Link to="/protected">Protected</Link> | {!user ? <><Link to="/login">Login</Link> | <Link to="/register">Register</Link></> : <button onClick={logout}>Logout</button>}
      </nav>
      <Routes>
        <Route path="/" element={<Landing/>} />
        <Route path="/login" element={<Login/>} />
        <Route path="/register" element={<Register/>} />
        <Route path="/protected" element={<Protected/>} />
      </Routes>
    </div>
  )
}
