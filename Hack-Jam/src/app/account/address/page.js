'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from '../../../styles/Profile.module.css';

const FIELDS = ['firstName', 'lastName', 'address1', 'city', 'province', 'zip', 'country'];
const FIELD_LABELS = {
  firstName: 'First Name',
  lastName: 'Last Name',
  address1: 'Address',
  city: 'City',
  province: 'State / Province',
  zip: 'ZIP / Postal Code',
  country: 'Country',
};

export default function AddressPage() {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState(null);
  const [view, setView] = useState('list');
  const [addresses, setAddresses] = useState([]);
  const [defaultAddressId, setDefaultAddressId] = useState(null);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [formData, setFormData] = useState({});
  const [originalData, setOriginalData] = useState({});
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [hasChanged, setHasChanged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) { router.push('/login'); return; }
    setAccessToken(token);
  }, [router]);

  useEffect(() => {
    if (!accessToken) return;
    fetchAddresses();
  }, [accessToken]);

  const fetchAddresses = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/customer/address', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, method: 'GET' }),
      });
      const data = await res.json();
      setAddresses(data.addresses || []);
      setDefaultAddressId(data.defaultAddressId || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openEdit = (addr) => {
    setSelectedAddress(addr);
    setFormData(addr || {});
    setOriginalData(addr || {});
    setSetAsDefault(addr?.id === defaultAddressId);
    setHasChanged(false);
    setView('form');
  };

  const openNew = () => {
    setSelectedAddress(null);
    setFormData({});
    setOriginalData({});
    setSetAsDefault(false);
    setHasChanged(false);
    setView('form');
  };

  const handleChange = (e) => {
    const updated = { ...formData, [e.target.name]: e.target.value };
    setFormData(updated);
    if (view === 'form' && selectedAddress) {
      setHasChanged(JSON.stringify(updated) !== JSON.stringify(originalData) || setAsDefault !== (selectedAddress?.id === defaultAddressId));
    } else {
      setHasChanged(true);
    }
  };

  const handleDefaultToggle = (e) => {
    setSetAsDefault(e.target.checked);
    if (selectedAddress) {
      setHasChanged(true);
    } else {
      setHasChanged(Object.keys(formData).some(k => formData[k]));
    }
  };

  const validateForm = () => {
    for (const field of FIELDS) {
      if (!formData[field]?.trim()) {
        alert(`${FIELD_LABELS[field]} is required`);
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      const method = selectedAddress ? 'UPDATE' : 'CREATE';
      await fetch('/api/customer/address', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, method, address: formData }),
      });

      if (setAsDefault && (selectedAddress?.id || method === 'CREATE')) {
        const newAddressId = selectedAddress?.id;
        if (newAddressId) {
          await fetch('/api/customer/address', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken, method: 'SET_DEFAULT', address: { id: newAddressId } }),
          });
        }
      }

      await fetchAddresses();
      setView('list');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAddress) return;
    setDeleting(true);
    try {
      await fetch('/api/customer/address', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, method: 'DELETE', address: { id: selectedAddress.id } }),
      });
      await fetchAddresses();
      setView('list');
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    await fetchAddresses();
    setCancelling(false);
    setView('list');
  };

  const isAnyLoading = submitting || deleting || cancelling;
  const isEditMode = view === 'form' && !!selectedAddress;
  const isSaveDisabled = isEditMode ? (!hasChanged || isAnyLoading) : isAnyLoading;

  if (loading) {
    return (
      <div className={styles.loadingPage}>
        <span className={styles.loadingSpinner} />
        Loading addresses...
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {isAnyLoading && (
        <div className={styles.overlay}>
          <span className={styles.spinner} />
          <p className={styles.overlayText}>
            {submitting && (isEditMode ? 'Updating address...' : 'Creating address...')}
            {deleting && 'Deleting address...'}
            {cancelling && 'Loading...'}
          </p>
        </div>
      )}

      <div className={styles.header}>
        <h1 className={styles.headerTitle}>Addresses</h1>
        <div className={styles.headerActions}>
          <button onClick={() => router.push('/account')} className={styles.btnBack} disabled={isAnyLoading}>
            ← Back
          </button>
          {view === 'list' && (
            <button onClick={openNew} className={styles.btnAdd} disabled={isAnyLoading}>
              + Add New
            </button>
          )}
        </div>
      </div>

      {view === 'list' && (
        <>
          {addresses.length === 0 ? (
            <p className={styles.noAddress}>No addresses saved yet.</p>
          ) : (
            <div className={styles.addressGrid}>
              {addresses.map((addr) => (
                <div key={addr.id} className={styles.addressCard}>
                  <div className={styles.addressCardTop}>
                    <span className={styles.addressCardName}>{addr.firstName} {addr.lastName}</span>
                    <button onClick={() => openEdit(addr)} className={styles.addressCardEdit}>Edit</button>
                  </div>
                  <p className={styles.addressCardLine}>{addr.address1}</p>
                  <p className={styles.addressCardLine}>{addr.city}, {addr.province} {addr.zip}</p>
                  <p className={styles.addressCardLine}>{addr.country}</p>
                  {addr.id === defaultAddressId && (
                    <span className={styles.defaultBadge}>Default</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {view === 'form' && (
        <div className={styles.card}>
          <div className={styles.formGrid}>
            {FIELDS.map((field) => (
              <div
                className={`${styles.formGroup} ${field === 'address1' ? styles.formGroupFull : ''}`}
                key={field}
              >
                <label>{FIELD_LABELS[field]} <span>*</span></label>
                <input
                  name={field}
                  value={formData[field] || ''}
                  onChange={handleChange}
                  disabled={isAnyLoading}
                />
              </div>
            ))}

            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={setAsDefault}
                onChange={handleDefaultToggle}
                disabled={isAnyLoading}
              />
              <span>Set as default address</span>
            </label>

            <div className={styles.actionRow}>
              <button
                className={styles.btnCancel}
                onClick={handleCancel}
                disabled={isAnyLoading}
              >
                {cancelling ? <><span className={styles.spinnerSm} />Loading...</> : 'Cancel'}
              </button>

              <button
                className={styles.btnSave}
                onClick={handleSubmit}
                disabled={isSaveDisabled}
              >
                {submitting
                  ? <><span className={styles.spinnerSm} />{isEditMode ? 'Updating...' : 'Creating...'}</>
                  : isEditMode ? 'Update Address' : 'Create Address'
                }
              </button>

              {isEditMode && (
                <button
                  className={styles.btnDelete}
                  onClick={handleDelete}
                  disabled={isAnyLoading}
                >
                  {deleting ? <><span className={styles.spinnerSm} />Deleting...</> : 'Delete'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
