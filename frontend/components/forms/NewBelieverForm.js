'use client';

import { useState, useEffect } from 'react';
import api from '../../lib/api';
import DatePicker from '../../components/DatePicker';
import NameInputWithPrefix from '../../components/ui/NameInputWithPrefix';
import styles from '../../styles/admin.module.css';

export default function NewBelieverForm({ onCancel, onSuccess, editing }) {
  const [formData, setFormData] = useState({
    name: '',
    namePrefix: '',
    dob: '',
    gender: '',
    age: '',
    phone: '',
    address: '',
    maritalStatus: '',
    whoBroughtToChurch: '',
    canContactPhoneLetter: false,
    canVisitHome: false,
    memberOfOtherChurch: false,
    otherChurchName: '',
    prayerNeeds: '',
    date: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Populate form when editing
  useEffect(() => {
    if (editing) {
      setFormData({
        name: editing.name || '',
        namePrefix: editing.namePrefix || '',
        dob: editing.dob ? editing.dob.split('T')[0] : '',
        gender: editing.gender || '',
        age: editing.age || '',
        phone: editing.phone || '',
        address: editing.address || '',
        maritalStatus: editing.maritalStatus || '',
        whoBroughtToChurch: editing.whoBroughtToChurch || '',
        canContactPhoneLetter: editing.canContactPhoneLetter || false,
        canVisitHome: editing.canVisitHome || false,
        memberOfOtherChurch: editing.memberOfOtherChurch || false,
        otherChurchName: editing.otherChurchName || '',
        prayerNeeds: editing.prayerNeeds || '',
        date: editing.date ? editing.date.split('T')[0] : '',
      });
    }
  }, [editing]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => {
      const updated = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      };

      // Auto-calculate age when date of birth changes
      if (name === 'dob' && value) {
        // Parse dd-MM-yyyy format
        const [day, month, year] = value.split('-').map(Number);
        const birthDate = new Date(year, month - 1, day);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }

        updated.age = age >= 0 ? age : '';
      }

      // Validate phone number to be exactly 10 digits
      if (name === 'phone' && value) {
        const phoneDigits = value.replace(/\D/g, '');
        updated.phone = phoneDigits;
      }

      // Validate name to only allow letters and spaces
      if (name === 'name' && value) {
        const nameValue = value.replace(/[^a-zA-Z\s]/g, '');
        updated.name = nameValue;
      }

      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate phone number is exactly 10 digits
    if (formData.phone && formData.phone.length !== 10) {
      setError('Phone number must be exactly 10 digits');
      setLoading(false);
      return;
    }

    try {
      if (editing) {
        await api.put(`/new-believers/${editing.id}`, formData);
      } else {
        await api.post('/new-believers', formData);
      }
      setSuccess(true);
      setFormData({
        name: '',
        namePrefix: '',
        dob: '',
        gender: '',
        age: '',
        phone: '',
        address: '',
        maritalStatus: '',
        whoBroughtToChurch: '',
        canContactPhoneLetter: false,
        canVisitHome: false,
        memberOfOtherChurch: false,
        otherChurchName: '',
        prayerNeeds: '',
        date: '',
      });
      
      setTimeout(() => {
        setSuccess(false);
        if (onSuccess) onSuccess();
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create new believer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.formGrid}>
        {/* Name with Prefix */}
        <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
          <NameInputWithPrefix
            label="Name"
            required
            nameValue={formData.name}
            prefixValue={formData.namePrefix}
            onNameChange={(val) => setFormData(prev => ({ ...prev, name: val }))}
            onPrefixChange={(val) => setFormData(prev => ({ ...prev, namePrefix: val }))}
            restrictFn={(val) => val.replace(/[^a-zA-Z\s]/g, '')}
          />
        </div>

        {/* DOB */}
        <div className={styles.formGroup}>
          <DatePicker
            label="Date of Birth"
            value={formData.dob}
            onChange={(value) => handleChange({ target: { name: 'dob', value } })}
          />
        </div>

        {/* Gender */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Gender</label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            className={styles.formSelect}
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>

        {/* Age */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Age</label>
          <input
            type="number"
            name="age"
            value={formData.age}
            onChange={handleChange}
            min="0"
            className={styles.formInput}
          />
        </div>

        {/* Phone */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Phone</label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            maxLength={10}
            pattern="[0-9]{10}"
            title="Phone number must be exactly 10 digits"
            className={styles.formInput}
          />
        </div>

        {/* Address */}
        <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
          <label className={styles.formLabel}>Address</label>
          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            rows="3"
            className={styles.formInput}
          />
        </div>

        {/* Marital Status */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Marital Status</label>
          <select
            name="maritalStatus"
            value={formData.maritalStatus}
            onChange={handleChange}
            className={styles.formSelect}
          >
            <option value="">Select Status</option>
            <option value="Married">Married</option>
            <option value="Unmarried">Unmarried</option>
            <option value="Widow/ER">Widow/ER</option>
          </select>
        </div>

        {/* Who Brought you to Church */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Who Brought you to Church?</label>
          <input
            type="text"
            name="whoBroughtToChurch"
            value={formData.whoBroughtToChurch}
            onChange={handleChange}
            className={styles.formInput}
          />
        </div>

        {/* Can we Contact Through Phone / Letter */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Can we Contact Through Phone / Letter?</label>
          <div style={{ display: 'flex', gap: '16px', marginTop: '4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#2d3748', cursor: 'pointer' }}>
              <input
                type="radio"
                name="canContactPhoneLetter"
                value="true"
                checked={formData.canContactPhoneLetter === true}
                onChange={(e) => setFormData(prev => ({ ...prev, canContactPhoneLetter: e.target.value === 'true' }))}
                style={{ cursor: 'pointer' }}
              />
              Yes
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#2d3748', cursor: 'pointer' }}>
              <input
                type="radio"
                name="canContactPhoneLetter"
                value="false"
                checked={formData.canContactPhoneLetter === false}
                onChange={(e) => setFormData(prev => ({ ...prev, canContactPhoneLetter: e.target.value === 'true' }))}
                style={{ cursor: 'pointer' }}
              />
              No
            </label>
          </div>
        </div>

        {/* Can We Visit Your Home */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Can We Visit Your Home?</label>
          <div style={{ display: 'flex', gap: '16px', marginTop: '4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#2d3748', cursor: 'pointer' }}>
              <input
                type="radio"
                name="canVisitHome"
                value="true"
                checked={formData.canVisitHome === true}
                onChange={(e) => setFormData(prev => ({ ...prev, canVisitHome: e.target.value === 'true' }))}
                style={{ cursor: 'pointer' }}
              />
              Yes
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#2d3748', cursor: 'pointer' }}>
              <input
                type="radio"
                name="canVisitHome"
                value="false"
                checked={formData.canVisitHome === false}
                onChange={(e) => setFormData(prev => ({ ...prev, canVisitHome: e.target.value === 'true' }))}
                style={{ cursor: 'pointer' }}
              />
              No
            </label>
          </div>
        </div>

        {/* Are you a member of any other church */}
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Are you a member of any other church?</label>
          <div style={{ display: 'flex', gap: '16px', marginTop: '4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#2d3748', cursor: 'pointer' }}>
              <input
                type="radio"
                name="memberOfOtherChurch"
                value="true"
                checked={formData.memberOfOtherChurch === true}
                onChange={(e) => setFormData(prev => ({ ...prev, memberOfOtherChurch: e.target.value === 'true' }))}
                style={{ cursor: 'pointer' }}
              />
              Yes
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#2d3748', cursor: 'pointer' }}>
              <input
                type="radio"
                name="memberOfOtherChurch"
                value="false"
                checked={formData.memberOfOtherChurch === false}
                onChange={(e) => setFormData(prev => ({ ...prev, memberOfOtherChurch: e.target.value === 'true' }))}
                style={{ cursor: 'pointer' }}
              />
              No
            </label>
          </div>
        </div>

        {/* Other Church Name - Conditional */}
        {formData.memberOfOtherChurch && (
          <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
            <label className={styles.formLabel}>Church Name *</label>
            <input
              type="text"
              name="otherChurchName"
              value={formData.otherChurchName}
              onChange={handleChange}
              required={formData.memberOfOtherChurch}
              className={styles.formInput}
            />
          </div>
        )}

        {/* Prayer Needs */}
        <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
          <label className={styles.formLabel}>Prayer Needs</label>
          <textarea
            name="prayerNeeds"
            value={formData.prayerNeeds}
            onChange={handleChange}
            rows="4"
            className={styles.formInput}
          />
        </div>

        {/* Date */}
        <div className={styles.formGroup}>
          <DatePicker
            label="Date"
            value={formData.date}
            onChange={(value) => setFormData(prev => ({ ...prev, date: value }))}
          />
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="alert alert-success" style={{ marginTop: '16px' }}>
          New believer registered successfully!
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginTop: '16px' }}>
          {error}
        </div>
      )}

      {/* Form Actions */}
      <div className={styles.modalFooter}>
        <button
          type="button"
          onClick={onCancel}
          className={styles.btnCancel}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className={styles.btnSubmit}
        >
          {loading ? 'Saving...' : (editing ? 'Update New Believer' : 'Save New Believer')}
        </button>
      </div>
    </form>
  );
}
