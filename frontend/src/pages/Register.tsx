import React from 'react'

const Register: React.FC = () => {
  return (
    <div>
      <h2>Register</h2>
      <p>Placeholder register page — replace with real `./pages/Register` implementation when ready.</p>
      <form className="auth-form">
        <label>
          Name
          <input type="text" name="name" />
        </label>
        <label>
          Email
          <input type="email" name="email" />
        </label>
        <label>
          Password
          <input type="password" name="password" />
        </label>
        <button type="submit">Create account</button>
      </form>
    </div>
  )
}

export default Register
