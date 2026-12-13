import React, { useState, useEffect, useRef } from 'react';
import { Api } from '../api';
import { Icons } from './Icons';
import { Modal } from './Modal';

const NAV_COMMANDS = [
  { label: 'Go to Dashboard', hash: '#/dashboard', Icon: Icons.Dashboard },
  { label: 'Go to Members Directory', hash: '#/members', Icon: Icons.Members },
  { label: 'Go to Fast Attendance Desk', hash: '#/attendance', Icon: Icons.Attendance },
  { label: 'Go to Membership Plans', hash: '#/plans', Icon: Icons.Plans },
  { label: 'Go to Payments Ledger', hash: '#/payments', Icon: Icons.Payments },
  { label: 'Go to Trainers & Staff', hash: '#/trainers', Icon: Icons.Trainers },
  { label: 'Go to Classes', hash: '#/classes', Icon: Icons.Classes },
  { label: 'Go to Executive Reports', hash: '#/reports', Icon: Icons.Reports },
  { label: 'Go to Settings', hash: '#/settings', Icon: Icons.Settings },
];

export function CommandPalette({ isOpen, onClose, navigate }) {
  const [query, setQuery] = useState('');
  const [members, setMembers] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setMembers([]);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setMembers([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await Api.get('/members', { search: trimmed });
        if (res.success) setMembers(res.data.slice(0, 5));
      } catch {
        setMembers([]);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  const filteredNav = NAV_COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (hash) => {
    navigate(hash);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Command Palette">
      <div style={{ marginBottom: 12 }}>
        <input
          ref={inputRef}
          type="text"
          className="form-input"
          placeholder="Type a command or search members..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ height: 42, fontSize: 14 }}
          autoComplete="off"
        />
      </div>

      <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {members.length > 0 && (
          <>
            <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 700, padding: '4px 6px' }}>
              Matching Members
            </div>
            {members.map((m) => (
              <div
                key={m._id}
                className="nav-item"
                style={{ justifyContent: 'space-between' }}
                onClick={() => handleSelect(`#/members/${m._id}`)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icons.User size={15} />
                  <strong style={{ color: 'var(--text)' }}>{m.name}</strong>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>({m.phone})</span>
                </div>
                <span className={`badge ${m.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                  {m.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </>
        )}

        <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, padding: '4px 6px' }}>
          Navigation
        </div>
        {filteredNav.map((cmd) => (
          <div key={cmd.hash} className="nav-item" onClick={() => handleSelect(cmd.hash)}>
            <cmd.Icon size={15} />
            <span>{cmd.label}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}
