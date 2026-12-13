import React, { useEffect, useState, useCallback } from 'react';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useTheme } from '../context/ThemeContext';

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const [section, setSection] = useState('profile');
  const [gym, setGym] = useState(null);
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: '',
    ownerName: '',
    phone: '',
    email: '',
    gstin: '',
    address: '',
    city: '',
    gracePeriodDays: 3,
  });

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
  });

  const toast = useToast();

  const loadSettings = useCallback(async () => {
    try {
      const res = await Api.get('/settings');
      if (res.success) {
        const g = res.data.gym;
        setGym(g);
        setUsers(res.data.users);
        setProfileForm({
          name: g.name || '',
          ownerName: g.ownerName || '',
          phone: g.phone || '',
          email: g.email || '',
          gstin: g.gstin || '27AAACG0561K1Z2',
          address: g.address || 'Powai',
          city: g.city || 'Mumbai',
          gracePeriodDays: g.settings?.gracePeriodDays ?? 3,
        });
      }
    } catch (err) {
      toast.error('Failed to load settings: ' + err.message);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await Api.patch('/settings/profile', profileForm);
      if (res.success) {
        setGym(res.data);
        toast.success('Gym profile updated successfully.');
      }
    } catch (err) {
      toast.error(err.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePolicies = async () => {
    try {
      const res = await Api.patch('/settings/profile', { gracePeriodDays: profileForm.gracePeriodDays });
      if (res.success) toast.success('Membership policies saved.');
    } catch (err) {
      toast.error(err.message || 'Save failed.');
    }
  };

  const handleAddUser = async () => {
    if (!newUser.name.trim() || !newUser.email.trim() || !newUser.password) {
      toast.error('Please enter all required fields.');
      return;
    }
    try {
      const res = await Api.post('/settings/users', {
        ...newUser,
        name: newUser.name.trim(),
        email: newUser.email.trim(),
      });
      if (res.success) {
        toast.success('Team member added.');
        setUserModalOpen(false);
        setNewUser({ name: '', email: '', password: '', role: 'staff' });
        loadSettings();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to add user.');
    }
  };

  const updateField = (k) => (e) => setProfileForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="page-shell page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure gym profile, tax identifiers, users, and membership policies.</p>
        </div>
      </div>

      <div className="tabs-nav">
        {[
          { id: 'profile', label: 'Gym Profile' },
          { id: 'users', label: 'Users & Roles' },
          { id: 'membership', label: 'Membership Policies' },
          { id: 'appearance', label: 'Appearance & System' },
        ].map((t) => (
          <button
            key={t.id}
            className={`tab-btn ${section === t.id ? 'active' : ''}`}
            onClick={() => setSection(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!gym ? (
        <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading configurations...</div>
      ) : (
        <>
          {section === 'profile' && (
            <div className="section-card page-enter" style={{ maxWidth: 640 }}>
              <div className="section-card-title" style={{ marginBottom: 20 }}>Gym Information</div>
              <form onSubmit={handleSaveProfile}>
                <div className="form-group">
                  <label className="form-label">Gym Legal Name</label>
                  <input type="text" className="form-input" value={profileForm.name} onChange={updateField('name')} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Owner Name</label>
                    <input type="text" className="form-input" value={profileForm.ownerName} onChange={updateField('ownerName')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Phone</label>
                    <input type="tel" className="form-input" value={profileForm.phone} onChange={updateField('phone')} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Official Email</label>
                    <input type="email" className="form-input" value={profileForm.email} onChange={updateField('email')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">GSTIN / Tax ID</label>
                    <input type="text" className="form-input" value={profileForm.gstin} onChange={updateField('gstin')} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Premises Address</label>
                    <input type="text" className="form-input" value={profileForm.address} onChange={updateField('address')} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input type="text" className="form-input" value={profileForm.city} onChange={updateField('city')} />
                  </div>
                </div>
                <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {section === 'users' && (
            <div className="table-container page-enter" style={{ maxWidth: 780 }}>
              <div className="table-toolbar">
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Authorized Staff & Team Members</div>
                <button className="btn btn-primary btn-sm" onClick={() => setUserModalOpen(true)}>
                  <Icons.Plus size={14} /> Add User
                </button>
              </div>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <div className="member-cell">
                            <div className="member-avatar" style={{ width: 26, height: 26, fontSize: 11 }}>{u.name.charAt(0)}</div>
                            <span className="member-name">{u.name}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                        <td>
                          <span className={`badge ${u.role === 'owner' ? 'badge-success' : 'badge-neutral'}`} style={{ textTransform: 'capitalize' }}>
                            {u.role}
                          </span>
                        </td>
                        <td><span className="badge badge-success">Active</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'membership' && (
            <div className="section-card page-enter" style={{ maxWidth: 640 }}>
              <div className="section-card-title" style={{ marginBottom: 16 }}>Turnstile & Renewal Policies</div>
              <div className="form-group">
                <label className="form-label">Expiry Grace Period (Days)</label>
                <input
                  type="number"
                  className="form-input"
                  value={profileForm.gracePeriodDays}
                  onChange={updateField('gracePeriodDays')}
                />
                <span className="form-hint">Number of days a member can enter after plan expiry before access is blocked.</span>
              </div>
              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">Currency Symbol</label>
                <input type="text" className="form-input" value="₹" readOnly style={{ opacity: 0.8 }} />
                <span className="form-hint">Default currency configured for Indian Rupee (INR).</span>
              </div>
              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" onClick={handleSavePolicies}>Save Policies</button>
              </div>
            </div>
          )}

          {section === 'appearance' && (
            <div className="section-card page-enter" style={{ maxWidth: 640 }}>
              <div className="section-card-title" style={{ marginBottom: 16 }}>Interface & System</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
                  <div>
                    <strong style={{ color: 'var(--text)' }}>Appearance Theme</strong>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      Choose between Dark Mode (default) and Light Mode. Saved automatically to this device.
                    </div>
                  </div>
                  <div className="theme-segmented" role="group" aria-label="Theme preference">
                    <button
                      type="button"
                      className={`theme-segmented-btn ${theme === 'dark' ? 'active' : ''}`}
                      onClick={() => setTheme('dark')}
                      aria-pressed={theme === 'dark'}
                    >
                      <Icons.Moon size={13} />
                      <span>Dark</span>
                    </button>
                    <button
                      type="button"
                      className={`theme-segmented-btn ${theme === 'light' ? 'active' : ''}`}
                      onClick={() => setTheme('light')}
                      aria-pressed={theme === 'light'}
                    >
                      <Icons.Sun size={13} />
                      <span>Light</span>
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ color: 'var(--text)' }}>Multi-Tenant Enforcement</strong>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Tenant queries strictly isolated by authenticated user gymId.</div>
                  </div>
                  <span className="badge badge-success">Enforced</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Add Authorized Gym User"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setUserModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleAddUser}>Add Team Member</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Full Name *</label>
          <input type="text" className="form-input" value={newUser.name} onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Rahul Verma" required />
        </div>
        <div className="form-group">
          <label className="form-label">Email *</label>
          <input type="email" className="form-input" value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} placeholder="rahul@ironhouse.in" required />
        </div>
        <div className="form-group">
          <label className="form-label">Temporary Password *</label>
          <input type="password" className="form-input" value={newUser.password} onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))} placeholder="••••••••" required />
        </div>
        <div className="form-group">
          <label className="form-label">Role</label>
          <select className="form-select" value={newUser.role} onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}>
            <option value="staff">Front Desk Staff</option>
            <option value="manager">Gym Manager</option>
            <option value="trainer">Trainer</option>
          </select>
        </div>
      </Modal>
    </div>
  );
}
