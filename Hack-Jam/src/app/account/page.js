'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import styles from '../../styles/Account.module.css';

export default function AccountPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState('date_desc');
  const [filterStatus, setFilterStatus] = useState('all');
  const ordersPerPage = 9;

  useEffect(() => {
    const fetchCustomerData = async () => {
      const accessToken = localStorage.getItem('accessToken');
      if (!accessToken) { router.push('/login'); return; }
      try {
        const res = await fetch('/api/customer/info', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken }),
        });
        const data = await res.json();
        if (res.ok) {
          setCustomer(data.customer);
          setOrders(data.orders || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCustomerData();
  }, [router]);

  const handleLogout = () => {
    localStorage.clear();
    window.dispatchEvent(new Event('authChanged'));
    router.push('/');
  };

  const filteredOrders = useMemo(() => {
    if (filterStatus === 'all') return orders;
    return orders.filter((o) => {
      const fin = o.financialStatus?.toLowerCase() || '';
      const ful = o.fulfillmentStatus?.toLowerCase() || '';
      return fin === filterStatus || ful === filterStatus;
    });
  }, [orders, filterStatus]);

  const sortedOrders = useMemo(() => {
    const s = [...filteredOrders];
    switch (sortBy) {
      case 'date_asc': return s.sort((a, b) => new Date(a.processedAt) - new Date(b.processedAt));
      case 'price_low': return s.sort((a, b) => Number(a.totalPrice?.amount || 0) - Number(b.totalPrice?.amount || 0));
      case 'price_high': return s.sort((a, b) => Number(b.totalPrice?.amount || 0) - Number(a.totalPrice?.amount || 0));
      default: return s.sort((a, b) => new Date(b.processedAt) - new Date(a.processedAt));
    }
  }, [filteredOrders, sortBy]);

  useEffect(() => { setCurrentPage(1); }, [filterStatus, sortBy]);

  const totalPages = Math.ceil(sortedOrders.length / ordersPerPage);
  const currentOrders = useMemo(() => {
    const start = (currentPage - 1) * ordersPerPage;
    return sortedOrders.slice(start, start + ordersPerPage);
  }, [sortedOrders, currentPage]);

  if (loading) {
    return (
      <div className={styles.loading}>
        <span className={styles.spinner} />
        Loading your account...
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.accountCard}>
        <div className={styles.accountTop}>
          <div>
            <h2 className={styles.accountName}>{customer?.firstName} {customer?.lastName}</h2>
            <p className={styles.accountMeta}>{customer?.email}</p>
          </div>
          <div className={styles.accountActions}>
            <button onClick={() => router.push('/account/address')} className={styles.btnSecondary}>
              Addresses
            </button>
            <button onClick={() => router.push('/account/profile')} className={styles.btnSecondary}>
              Profile
            </button>
            <button onClick={handleLogout} className={styles.btnLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <h2 className={styles.sectionTitle}>Order History</h2>

      <div className={styles.controls}>
        <div className={styles.viewToggle}>
          <button onClick={() => setViewMode('grid')} className={viewMode === 'grid' ? styles.active : ''}>Grid</button>
          <button onClick={() => setViewMode('list')} className={viewMode === 'list' ? styles.active : ''}>List</button>
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refund</option>
          <option value="pending">Pending</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="unfulfilled">Unfulfilled</option>
          <option value="partially_refunded">Partially Refunded</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
          <option value="price_low">Price: Low → High</option>
          <option value="price_high">Price: High → Low</option>
        </select>
      </div>

      {currentOrders.length === 0 ? (
        <p className={styles.noOrders}>No orders found.</p>
      ) : (
        <>
          <div className={viewMode === 'grid' ? styles.ordersGrid : styles.ordersList}>
            {currentOrders.map((order) => {
              const financial = order.financialStatus?.toLowerCase() || 'unknown';
              const fulfillment = order.fulfillmentStatus?.toLowerCase() || 'unfulfilled';
              const orderId = order.id.split('/').pop();
              const total = Number(order.totalPrice?.amount || 0).toFixed(2);

              return (
                <div
                  key={order.id}
                  className={styles.orderCard}
                  onClick={() => router.push(`/account/orders/${orderId}`)}
                >
                  <div className={styles.orderHeader}>
                    <div>
                      <p className={styles.orderNumber}>{order.name}</p>
                      <p className={styles.orderDate}>
                        {new Date(order.processedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    <div className={styles.orderTotal}>Rs. {total}</div>
                  </div>
                  <div className={styles.orderBadges}>
                    <span className={`${styles.badge} ${styles[financial] || ''}`}>{financial}</span>
                    <span className={`${styles.badge} ${styles[fulfillment] || ''}`}>{fulfillment}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>←</button>
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  className={currentPage === i + 1 ? styles.activePage : ''}
                  onClick={() => setCurrentPage(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
              <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>→</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
