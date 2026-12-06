
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'customer',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);

    try {
      const data = await api.signup({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
      });

      if (data.token) {
        localStorage.setItem('appointo_token', data.token);
        window.location.href = '/';
      } else {
        navigate('/login');
      }
    } catch (err) {
      setError(err.message || 'Unable to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section auth-section">
      <div className="container auth-container">
        <div className="page-heading">
          <span className="eyebrow">JOIN APPOINTO</span>
          <h1>Create Account</h1>
          <p>Join Appointo today.</p>
        </div>

        <form onSubmit={handleSubmit} className="form-card auth-card">
          <label>
            Full Name
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="Enter your name"
              autoComplete="name"
            />
          </label>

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
              minLength={8}
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              placeholder="Create a password"
              autoComplete="new-password"
            />
            <small className="muted">
              Minimum 8 characters.
            </small>
          </label>

          <label>
            Account Type
            <select
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value })
              }
            >
              <option value="customer">Customer</option>
              <option value="owner">Business Owner</option>
            </select>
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
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
