import React, { useState } from 'react';
import { Api } from '../api';
import { useToast } from '../components/Toast';
import { ThemeToggle } from '../components/ThemeToggle';

export function AuthView({ onLoginSuccess }) {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    gymName: '',
    ownerName: '',
    email: '',
    password: '',
    phone: '',
  });

  const toast = useToast();

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const fillDemo = () => {
    setForm((prev) => ({
      ...prev,
      email: 'vikram@ironhouse.in',
      password: 'admin123',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await Api.post('/auth/login', {
          email: form.email.trim(),
          password: form.password,
        });
        if (res.success) {
          Api.setToken(res.token);
          toast.success(`Signed in to ${res.gym.name}`);
          onLoginSuccess(res.user, res.gym);
        }
      } else {
        const res = await Api.post('/auth/register', {
          gymName: form.gymName.trim(),
          ownerName: form.ownerName.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
        });
        if (res.success) {
          Api.setToken(res.token);
          toast.success('Gym created successfully.');
          onLoginSuccess(res.user, res.gym);
        }
      }
    } catch (err) {
      toast.error(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg)',
        padding: 24,
        position: 'relative',
        zIndex: 1,
      }}
    >
      <div className="auth-theme-toggle-wrap">
        <ThemeToggle showLabel />
      </div>
      <div
        className="auth-card page-enter"
        style={{
          width: '100%',
          maxWidth: 380,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '32px 28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <div className="brand-glyph">G</div>
          <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em' }}>GYMFLOW</div>
        </div>

        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>
            {mode === 'login' ? 'Welcome back' : 'Create your gym account'}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {mode === 'login'
              ? 'Sign in to manage your members and operations.'
              : 'Start your 14-day free trial. No credit card required.'}
          </p>
        </div>

        {mode === 'login' && (
          <div
            style={{
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 12px',
              marginBottom: 20,
              fontSize: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Demo:</span>{' '}
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>vikram@ironhouse.in</span>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 11, padding: '2px 6px' }}
            >
              Use Demo
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label className="form-label">Gym Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Iron House Fitness"
                  value={form.gymName}
                  onChange={updateField('gymName')}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Owner Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Vikram Oberoi"
                  value={form.ownerName}
                  onChange={updateField('ownerName')}
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="name@gym.com"
              value={form.email}
              onChange={updateField('email')}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={form.password}
              onChange={updateField('password')}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-input"
                placeholder="+91 98200 00000"
                value={form.phone}
                onChange={updateField('phone')}
                required
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 10, padding: 10 }}
          >
            {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Gym'}
          </button>
        </form>

        <div
          style={{
            marginTop: 24,
            textAlign: 'center',
            fontSize: 12,
            color: 'var(--text-secondary)',
            borderTop: '1px solid var(--border)',
            paddingTop: 16,
          }}
        >
          {mode === 'login' ? (
            <>
              New to GymFlow?{' '}
              <button
                type="button"
                onClick={() => setMode('register')}
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}
              >
                Create Gym Account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}
              >
                Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
