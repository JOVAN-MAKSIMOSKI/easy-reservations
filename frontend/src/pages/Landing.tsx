import React, { useContext } from 'react'
import { AuthContext } from '../auth/AuthContext'

export default function Landing(){
  const { user, logout } = useContext(AuthContext);
  console.log('Landing user:', user);
  return (
    <div>
      <h1>Welcome to Easy Reservation</h1>
      <p>You are {user ? `logged in as ${user.name || user.email}` : 'not logged in'}.</p>
      {user && <button onClick={logout}>Log out</button>}
    </div>
  )
}
