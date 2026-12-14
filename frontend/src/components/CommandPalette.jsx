import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Api } from '../api';
import { Icons } from './Icons';
import { Modal } from './Modal';

const NAV_COMMANDS = [
  { label: 'Go to Dashboard', path: '/dashboard', Icon: Icons.Dashboard },
  { label: 'Go to Members Directory', path: '/members', Icon: Icons.Members },
  { label: 'Go to Fast Attendance Desk', path: '/attendance', Icon: Icons.Attendance },
  { label: 'Go to Membership Plans', path: '/plans', Icon: Icons.Plans },
  { label: 'Go to Payments Ledger', path: '/payments', Icon: Icons.Payments },
  { label: 'Go to Trainers & Staff', path: '/trainers', Icon: Icons.Trainers },
  { label: 'Go to Classes', path: '/classes', Icon: Icons.Classes },
  { label: 'Go to Executive Reports', path: '/reports', Icon: Icons.Reports },
  { label: 'Go to Settings', path: '/settings', Icon: Icons.Settings },
];

export function CommandPalette({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [members, setMembers] = useState([]);
  const [searchState, setSearchState] = useState('idle');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setMembers([]);
      setSearchState('idle');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setMembers([]);
      setSearchState('idle');
      return undefined;
    }

    let cancelled = false;
    setMembers([]);
    setSearchState('loading');
    const timer = setTimeout(async () => {
      try {
        const res = await Api.get('/members', { search: trimmed });
        if (cancelled) return;
        setMembers(res.success ? res.data.slice(0, 5) : []);
        setSearchState(res.success ? 'success' : 'error');
      } catch {
        if (!cancelled) {
          setMembers([]);
          setSearchState('error');
        }
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const trimmedQuery = query.trim().toLowerCase();
  const filteredNav = NAV_COMMANDS.filter((command) =>
    command.label.toLowerCase().includes(trimmedQuery)
  );
  const memberEntries = members.map((member) => ({
    id: `member-${member._id}`,
    label: member.name,
    detail: member.phone,
    Icon: Icons.User,
    path: `/members/${member._id}`,
    status: member.status,
  }));
  const navEntries = filteredNav.map((command) => ({
    id: `nav-${command.path.replace(/[^a-z0-9]/gi, '-')}`,
    label: command.label,
    Icon: command.Icon,
    path: command.path,
  }));
  const entries = [...memberEntries, ...navEntries];
  const activeEntry = entries[activeIndex];

  useEffect(() => {
    setActiveIndex((current) => {
      if (entries.length === 0) return -1;
      if (current < 0) return 0;
      return Math.min(current, entries.length - 1);
    });
  }, [query, entries.length]);

  const handleSelect = (path) => {
    navigate(path);
    onClose();
  };

  const handleInputKeyDown = (event) => {
    if (event.key === 'ArrowDown' && entries.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % entries.length);
    } else if (event.key === 'ArrowUp' && entries.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current <= 0 ? entries.length - 1 : current - 1));
    } else if (event.key === 'Enter' && activeEntry) {
      event.preventDefault();
      handleSelect(activeEntry.path);
    }
  };

  const renderOption = (entry, index) => {
    const isActive = index === activeIndex;
    return (
      <div
        key={entry.id}
        id={entry.id}
        role="option"
        aria-selected={isActive}
        aria-posinset={index + 1}
        aria-setsize={entries.length}
        className={`nav-item command-palette-option ${isActive ? 'is-active' : ''}`}
        onMouseMove={() => setActiveIndex(index)}
        onClick={() => handleSelect(entry.path)}
      >
        <div className="command-palette-option-main">
          <entry.Icon size={15} />
          <strong>{entry.label}</strong>
          {entry.detail && <span className="command-palette-option-detail">({entry.detail})</span>}
        </div>
        {entry.status && (
          <span className={`badge ${entry.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
            {entry.status.replace('_', ' ')}
          </span>
        )}
      </div>
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Command Palette">
      <div className="command-palette-search">
        <input
          ref={inputRef}
          type="text"
          className="form-input"
          placeholder="Type a command or search members..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleInputKeyDown}
          style={{ height: 42, fontSize: 14 }}
          autoComplete="off"
          aria-label="Search commands and members"
          aria-autocomplete="list"
          aria-controls="command-palette-results"
          aria-activedescendant={activeEntry?.id}
        />
        <span className="command-palette-hint">Use ↑ ↓ to move, Enter to open, Esc to close</span>
      </div>

      <div className="command-palette-results">
        <div
          id="command-palette-results"
          role="listbox"
          aria-label="Commands and matching members"
        >
          {memberEntries.length > 0 && (
            <div role="group" aria-label="Matching Members">
              <div className="command-palette-group-label" aria-hidden="true">
                Matching Members
              </div>
              {memberEntries.map((entry, index) => renderOption(entry, index))}
            </div>
          )}
          {navEntries.length > 0 && (
            <div role="group" aria-label="Navigation">
              <div className="command-palette-group-label" aria-hidden="true">
                Navigation
              </div>
              {navEntries.map((entry, index) =>
                renderOption(entry, memberEntries.length + index)
              )}
            </div>
          )}
        </div>

        {searchState === 'loading' && (
          <div className="command-palette-status" role="status" aria-live="polite">
            Searching members…
          </div>
        )}
        {searchState === 'error' && (
          <div className="command-palette-status" role="status" aria-live="polite">
            Member search is unavailable. You can still use navigation commands.
          </div>
        )}
        {searchState === 'success' && memberEntries.length === 0 && (
          <div className="command-palette-status" role="status" aria-live="polite">
            No matching members.
          </div>
        )}

        {entries.length === 0 && searchState !== 'loading' && searchState !== 'error' && (
          <div className="command-palette-status" role="status" aria-live="polite">
            {trimmedQuery.length < 2
              ? 'Type at least 2 characters to search members.'
              : 'No matching commands or members.'}
          </div>
        )}
      </div>
    </Modal>
  );
}
