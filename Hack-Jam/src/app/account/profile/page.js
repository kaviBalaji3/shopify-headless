'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from '../../../styles/Profile.module.css';

export default function ProfilePage() {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState(null);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({});
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanged, setHasChanged] = useState(false);
  const [error, setError] = useState('');
  const [countries, setCountries] = useState([]);
  const [countryCode, setCountryCode] = useState('91');
  const dialCodeMap = {
    IN: "91"
  };


  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) { router.push('/login'); return; }
    setAccessToken(token);
    fetchCountries();
  }, [router]);

  useEffect(() => {
    if (!accessToken) return;
    fetchProfile();
  }, [accessToken]);

  const fetchCountries = async () => {
    try {
      const res = await fetch('/api/customer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'COUNTRIES', accessToken: '' }),
      });
      const data = await res.json();
      setCountries(data.countries || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/customer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, method: 'GET' }),
      });
      const data = await res.json();
      if (data.customer) {
        setProfile(data.customer);
        setFormData(data.customer);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const updated = { ...formData, [e.target.name]: e.target.value };
    setFormData(updated);
    setHasChanged(JSON.stringify(updated) !== JSON.stringify(profile));
  };

  const handlePhoneChange = (e) => {
    const number = e.target.value.replace(/\D/g, '');

    const updated = {
      ...formData,
      phone: number ? `+${countryCode}${number}` : ''
    };

    setFormData(updated);
    setHasChanged(JSON.stringify(updated) !== JSON.stringify(profile));
  };


  const isValidPhone = (phone) => {
    if (!phone) return true;
    return /^\+[1-9]\d{7,14}$/.test(phone);
  };


  const handleSave = async () => {
    if (!hasChanged) return;
    if (!isValidPhone(formData.phone)) {
      setError("Phone number is invalid");
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/customer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, method: 'UPDATE', customer: formData }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.[0]?.message || 'Update failed');
        return;
      }
      setProfile(data.customer);
      setEditing(false);
      setHasChanged(false);
    } catch {
      setError('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const phoneNumber = formData.phone?.replace(`+${countryCode}`, '') || '';

  if (loading) {
    return (
      <div className={styles.loadingPage}>
        <span className={styles.loadingSpinner} />
        Loading profile...
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.headerTitle}>Profile</h1>
        <div className={styles.headerActions}>
          <button onClick={() => router.push('/account')} className={styles.btnBack}>← Back</button>
          {!editing && (
            <button onClick={() => setEditing(true)} className={styles.btnEdit}>Edit</button>
          )}
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {!editing && profile && (
        <div className={styles.card}>
          <div className={styles.detailGrid}>
            <div className={styles.detailItem}>
              <label>First Name</label>
              <p>{profile.firstName}</p>
            </div>
            <div className={styles.detailItem}>
              <label>Last Name</label>
              <p>{profile.lastName}</p>
            </div>
            <div className={styles.detailItem}>
              <label>Email</label>
              <p>{profile.email}</p>
            </div>
            <div className={styles.detailItem}>
              <label>Phone</label>
              <p>{profile.phone || '—'}</p>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className={styles.card}>
          <div className={styles.formGrid}>
            {['firstName', 'lastName', 'email'].map((field) => (
              <div className={styles.formGroup} key={field}>
                <label>{field === 'firstName' ? 'First Name' : field === 'lastName' ? 'Last Name' : 'Email'} <span>*</span></label>
                <input
                  name={field}
                  value={formData[field] || ''}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>
            ))}

            <div className={styles.formGroup}>
              <label>Phone</label>
              <div className={styles.phoneRow}>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  disabled={saving}
                >
                  {countries.map((c) => (
                    <option key={c.isoCode} value={dialCodeMap[c.isoCode] || ''}>
                      {c.name} (+{dialCodeMap[c.isoCode] || ''})
                    </option>
                  ))}
                </select>
                <input
                  value={phoneNumber}
                  placeholder="Enter Phone Number"
                  onChange={handlePhoneChange}
                  disabled={saving}
                />
              </div>
            </div>

            <div className={styles.actionRow}>
              <button
                className={styles.btnCancel}
                onClick={() => { setEditing(false); setFormData(profile); setHasChanged(false); setError(''); }}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className={styles.btnSave}
                onClick={handleSave}
                disabled={!hasChanged || saving}
              >
                {saving ? <><span className={styles.spinnerSm} />Saving...</> : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
