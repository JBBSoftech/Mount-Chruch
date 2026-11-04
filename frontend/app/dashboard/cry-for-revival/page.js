'use client';
import { useState, useEffect } from 'react';
import api from '../../../lib/api';
import DatePicker from '../../../components/DatePicker';
import styles from '../../../styles/cry-for-revival.module.css';

const restrictToNumbersOnly = (value) => {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[^0-9]/g, '');
};

export default function CryForRevivalPage() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [song, setSong] = useState('');
  const [worship, setWorship] = useState('');
  const [prayer, setPrayer] = useState('');
  const [bibleMeditation, setBibleMeditation] = useState('');
  const [attendance, setAttendance] = useState({
    male: 0,
    female: 0,
    children: 0
  });
  const [savedData, setSavedData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchTodayData();
  }, [date]);

  const fetchTodayData = async () => {
    try {
      const response = await api.get(`/services/cry-for-revival/${date}`);
      if (response.data) {
        setSavedData(response.data);
        setSong(response.data.song || '');
        setWorship(response.data.worship || '');
        setPrayer(response.data.prayer || '');
        setBibleMeditation(response.data.bibleMeditation || '');
        setAttendance({
        male: response.data.totalMale || 0,
        female: response.data.totalFemale || 0,
        children: response.data.totalChildren || 0
      });
      }
    } catch (error) {
      // Data doesn't exist yet, that's fine
      setSavedData(null);
      setSong('');
      setWorship('');
      setPrayer('');
      setBibleMeditation('');
      setAttendance({ male: 0, female: 0, children: 0 });
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage('');
    
    try {
      const total = attendance.male + attendance.female + attendance.children;
      const data = {
        date,
        song,
        worship,
        prayer,
        bibleMeditation,
        totalMale: attendance.male,
        totalFemale: attendance.female,
        totalChildren: attendance.children,
        total
      };

      if (savedData) {
        await api.put(`/services/cry-for-revival/${savedData.id}`, data);
        setMessage('Data updated successfully!');
      } else {
        await api.post('/services/cry-for-revival', data);
        setMessage('Data saved successfully!');
      }
      
      fetchTodayData();
    } catch (error) {
      setMessage('Error saving data. Please try again.');
      console.error('Save error:', error);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const calculateTotal = () => {
    return attendance.male + attendance.female + attendance.children;
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          Cry for Revival
        </h1>
        <p className={styles.subtitle}>
          Record and manage your revival service details
        </p>
      </div>

      {message && (
        <div className={`${styles.message} ${message.includes('success') ? styles.success : styles.error}`}>
          {message}
        </div>
      )}

      <div className={styles.grid2}>
        {/* Date Selection */}
        <div className={styles.card}>
          <DatePicker label="Date" value={date} onChange={setDate} />
        </div>

        {/* Attendance Summary */}
        <div className={styles.card}>
          <h3 className={styles.sectionTitle}>
            Total
          </h3>
          <div className={styles.statsTotal}>
            {calculateTotal()}
          </div>
          <div className={styles.statsRow}>
            <span>Male: {attendance.male}</span>
            <span>Female: {attendance.female}</span>
            <span>Children: {attendance.children}</span>
          </div>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className={styles.grid2}>
        {/* Song */}
        <div className={styles.card}>
          <label className={styles.sectionTitle}>
            🎵 Song
          </label>
          <textarea
            value={song}
            onChange={(e) => setSong(e.target.value)}
            placeholder="Enter song details..."
            rows={4}
            className={styles.textarea}
          />
        </div>

        {/* Worship */}
        <div className={styles.card}>
          <label className={styles.sectionTitle}>
            🙏 Worship
          </label>
          <textarea
            value={worship}
            onChange={(e) => setWorship(e.target.value)}
            placeholder="Enter worship details..."
            rows={4}
            className={styles.textarea}
          />
        </div>

        {/* Prayer */}
        <div className={styles.card}>
          <label className={styles.sectionTitle}>
            🙏 Prayer
          </label>
          <textarea
            value={prayer}
            onChange={(e) => setPrayer(e.target.value)}
            placeholder="Enter prayer details..."
            rows={4}
            className={styles.textarea}
          />
        </div>

        {/* Bible Meditation */}
        <div className={styles.card}>
          <label className={styles.sectionTitle}>
            📖 Bible Meditation
          </label>
          <textarea
            value={bibleMeditation}
            onChange={(e) => setBibleMeditation(e.target.value)}
            placeholder="Enter bible meditation details..."
            rows={4}
            className={styles.textarea}
          />
        </div>
      </div>

      {/* Attendance Details */}
      <div className={styles.card}>
        <h3 className={styles.sectionTitle}>
          👥 Attendance Details
        </h3>
        <div className={styles.formGrid}>
          <div>
            <label className={styles.sectionTitle}>
              Male
            </label>
            <input
              type="number"
              min="0"
              value={attendance.male}
              onChange={(e) => setAttendance(prev => ({ ...prev, male: parseInt(restrictToNumbersOnly(e.target.value)) || 0 }))}
              className={styles.input}
            />
          </div>
          <div>
            <label className={styles.sectionTitle}>
              Female
            </label>
            <input
              type="number"
              min="0"
              value={attendance.female}
              onChange={(e) => setAttendance(prev => ({ ...prev, female: parseInt(restrictToNumbersOnly(e.target.value)) || 0 }))}
              className={styles.input}
            />
          </div>
          <div>
            <label className={styles.sectionTitle}>
              Children
            </label>
            <input
              type="number"
              min="0"
              value={attendance.children}
              onChange={(e) => setAttendance(prev => ({ ...prev, children: parseInt(restrictToNumbersOnly(e.target.value)) || 0 }))}
              className={styles.input}
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className={styles.buttonRow}>
        <button
          onClick={handleSave}
          disabled={loading}
          className={`btn btn-primary ${styles.saveButton}`}
        >
          {loading ? 'Saving...' : 'Save Data'}
        </button>
      </div>
    </div>
  );
}
