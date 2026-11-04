
import React, { useState } from 'react';
import api from '../../lib/api';

const createEmptyEntry = () => ({
  membershipType: 'Member',
  title: 'Mr',
  name: '',
  memberId: null,
});

export default function ServiceLeaderEntries({
  label,
  value = [],
  onChange,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const [loading, setLoading] = useState(false);

  const entries = Array.isArray(value) && value.length
    ? value
    : [createEmptyEntry()];

  const updateEntry = (index, updates) => {
    const updated = [...entries];

    updated[index] = {
      ...updated[index],
      ...updates,
    };

    onChange(updated);
  };

  const searchMembers = async (query, index) => {
    setActiveIndex(index);
    setLoading(true);

    try {
      const response = await api.get('/members/search', {
        params: {
          q: query,
          take: 15,
        },
      });

      setSuggestions(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Member search failed:', error);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const selectMember = (index, member) => {
    updateEntry(index, {
      membershipType: 'Member',
      name: member.name,
      memberId: member.id,
    });

    setSuggestions([]);
    setActiveIndex(null);
  };

  const addEntry = () => {
    onChange([...entries, createEmptyEntry()]);
  };

  const removeEntry = (index) => {
    if (entries.length === 1) {
      onChange([createEmptyEntry()]);
      return;
    }

    onChange(entries.filter((_, i) => i !== index));
    setSuggestions([]);
    setActiveIndex(null);
  };

  return (
    <div className="mb-3">
      <label className="form-label fw-bold">{label}</label>

      {entries.map((entry, index) => (
        <div className="border rounded p-3 mb-3" key={index}>

          {/* Membership selection */}
          <div className="d-flex gap-4 mb-3">
            <label>
              <input
                type="radio"
                name={`${label}-${index}`}
                checked={entry.membershipType === 'Member'}
                onChange={() => {
                  updateEntry(index, {
                    membershipType: 'Member',
                    name: '',
                    memberId: null,
                  });

                  setSuggestions([]);
                  setActiveIndex(null);
                }}
              />
              {' '}Member
            </label>

            <label>
              <input
                type="radio"
                name={`${label}-${index}`}
                checked={entry.membershipType === 'Not Member'}
                onChange={() => {
                  updateEntry(index, {
                    membershipType: 'Not Member',
                    name: '',
                    memberId: null,
                  });

                  setSuggestions([]);
                  setActiveIndex(null);
                }}
              />
              {' '}Not Member
            </label>
          </div>

          {/* Title and name */}
          <div className="row">
            <div className="col-md-3 mb-2">
              <select
                className="form-select"
                value={entry.title || 'Mr'}
                onChange={(e) =>
                  updateEntry(index, { title: e.target.value })
                }
              >
                <option value="Mr">Mr</option>
                <option value="Ms">Ms</option>
                <option value="Mrs">Mrs</option>
              </select>
            </div>

            <div className="col-md-9 mb-2 position-relative">
              <input
                type="text"
                className="form-control"
                placeholder="Enter name"
                value={entry.name || ''}
                onFocus={() => {
                  if (entry.membershipType === 'Member') {
                    searchMembers(entry.name || '', index);
                  }
                }}
                onChange={(e) => {
                  const name = e.target.value;

                  updateEntry(index, {
                    name,
                    memberId: null,
                  });

                  if (entry.membershipType === 'Member') {
                    searchMembers(name, index);
                  }
                }}
              />

              {entry.membershipType === 'Member' &&
                activeIndex === index &&
                suggestions.length > 0 && (
                  <div
                    className="list-group position-absolute w-100 shadow"
                    style={{
                      zIndex: 1000,
                      maxHeight: '200px',
                      overflowY: 'auto',
                    }}
                  >
                    {suggestions.map((member) => (
                      <button
                        type="button"
                        className="list-group-item list-group-item-action"
                        key={member.id}
                        onClick={() => selectMember(index, member)}
                      >
                        {member.name}
                      </button>
                    ))}
                  </div>
                )}

              {entry.membershipType === 'Member' &&
                activeIndex === index &&
                loading && (
                  <small className="text-muted">
                    Searching members...
                  </small>
                )}
            </div>
          </div>

          {/* Add and remove */}
          <div className="d-flex gap-2 justify-content-end">
            <button
              type="button"
              className="btn btn-success btn-sm"
              onClick={addEntry}
            >
              +
            </button>

            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => removeEntry(index)}
            >
              −
            </button>
          </div>

        </div>
      ))}
    </div>
  );
}
