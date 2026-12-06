
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Login() {
  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await api.login({
        email: form.email.trim(),
        password: form.password,
      });

      if (!data.token) {
        throw new Error('Login token was not received.');
      }

      localStorage.setItem('appointo_token', data.token);
      window.location.href = '/';
    } catch (err) {
      setError(err.message || 'Unable to login. Please try again.');
      setLoading(false);
    }
  };

  return (
    <section className="section auth-section">
      <div className="container auth-container">
        <div className="page-heading">
          <span className="eyebrow">WELCOME TO APPOINTO</span>
          <h1>Welcome Back</h1>
          <p>Login to your Appointo account.</p>
        </div>

        <form onSubmit={handleSubmit} className="form-card auth-card">
          <label>
            Email
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              placeholder="Enter your email"
              autoComplete="email"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </label>

          {error && (
            <div className="alert error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-large full"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>

          <p className="auth-switch">
            Don't have an account? <Link to="/signup">Sign Up</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
