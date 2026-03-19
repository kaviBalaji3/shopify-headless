'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import styles from '../../../../styles/orderdetail.module.css';

function ItemSelectionModal({ type, items, onNext, onClose }) {
  const isRefund = type === 'refund';

  const [selected, setSelected] = useState(() => {
    const init = {};
    items.forEach(item => { init[item.id] = { checked: false, qty: 1 }; });
    return init;
  });

  const toggleItem = (id) => {
    setSelected(prev => ({
      ...prev,
      [id]: { ...prev[id], checked: !prev[id].checked },
    }));
  };

  const setQty = (id, val, max) => {
    const qty = Math.max(1, Math.min(max, Number(val)));
    setSelected(prev => ({ ...prev, [id]: { ...prev[id], qty } }));
  };

  const selectedItems = items.filter(i => selected[i.id]?.checked);

  const refundTotal = useMemo(() => {
    return selectedItems.reduce((sum, item) => {
      const qty = selected[item.id]?.qty || 1;
      return sum + (parseFloat(item.variant?.price || 0) * qty);
    }, 0).toFixed(2);
  }, [selected, selectedItems]);

  const handleNext = () => {
    const payload = selectedItems.map(item => ({
      lineItemId: item.id,
      quantity: selected[item.id]?.qty || 1,
    }));
    onNext(payload, parseFloat(refundTotal));
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalLarge}>
        <div className={styles.modalHeader}>
          <div className={`${styles.modalIcon} ${isRefund ? styles.modalIconRefund : styles.modalIconCancel}`}>
            {isRefund ? '↩' : '✕'}
          </div>
          <div>
            <h3 className={styles.modalTitle}>
              {isRefund ? 'Select Items to Refund' : 'Select Items to Cancel'}
            </h3>
            <p className={styles.modalSubtitle}>
              Choose which items and quantities you want to {isRefund ? 'refund' : 'cancel'}
            </p>
          </div>
        </div>

        <div className={styles.stepIndicator}>
          <span className={`${styles.step} ${styles.stepActive}`}>1</span>
          <span className={styles.stepLine} />
          <span className={styles.step}>2</span>
        </div>

        <div className={styles.itemSelectList}>
          {items.map(item => {
            const isChecked = selected[item.id]?.checked;
            const qty = selected[item.id]?.qty || 1;
            const price = parseFloat(item.variant?.price || 0);

            return (
              <div
                key={item.id}
                className={`${styles.itemSelectRow} ${isChecked ? styles.itemSelectRowActive : ''}`}
                onClick={() => toggleItem(item.id)}
              >
                <div className={styles.itemSelectCheck}>
                  <span className={`${styles.checkbox} ${isChecked ? styles.checkboxChecked : ''}`}>
                    {isChecked && '✓'}
                  </span>
                </div>

                <div className={styles.itemSelectImg}>
                  <img
                    src={item?.image?.src || item?.variant?.image?.url || '/placeholder.png'}
                    alt={item.title}
                  />
                </div>

                <div className={styles.itemSelectInfo}>
                  <p className={styles.itemSelectTitle}>{item.title}</p>
                  {item.variantTitle && (
                    <span className={styles.itemVariant}>{item.variantTitle}</span>
                  )}
                  <p className={styles.itemSelectMeta}>
                    Rs. {price.toFixed(2)} × ordered {item.quantity}
                  </p>
                </div>

                <div className={styles.itemSelectQty} onClick={e => e.stopPropagation()}>
                  {isChecked && (
                    <>
                      <p className={styles.qtyLabel}>Qty</p>
                      <div className={styles.qtyRow}>
                        <button
                          className={styles.qtyBtn}
                          onClick={() => setQty(item.id, qty - 1, item.quantity)}
                          disabled={qty <= 1}
                        >−</button>
                        <span className={styles.qtyVal}>{qty}</span>
                        <button
                          className={styles.qtyBtn}
                          onClick={() => setQty(item.id, qty + 1, item.quantity)}
                          disabled={qty >= item.quantity}
                        >+</button>
                      </div>
                      <p className={styles.qtySubtotal}>Rs. {(price * qty).toFixed(2)}</p>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {selectedItems.length > 0 && (
          <div className={styles.selectionSummary}>
            <span>{selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''} selected</span>
            <span className={styles.summaryAmount}>Rs. {refundTotal}</span>
          </div>
        )}

        <div className={styles.modalFooter}>
          <button className={styles.modalBtnSecondary} onClick={onClose}>
            Go Back
          </button>
          <button
            className={isRefund ? styles.modalBtnRefund : styles.modalBtnCancel}
            onClick={handleNext}
            disabled={selectedItems.length === 0}
          >
            Next: Choose Refund Method →
          </button>
        </div>
      </div>
    </div>
  );
}

function RefundMethodModal({ type, selectedItems, refundTotal, onConfirm, onBack, loading, error }) {
  const isRefund = type === 'refund';
  const [refundMethod, setRefundMethod] = useState('original');

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalLarge}>
        <div className={styles.modalHeader}>
          <div className={`${styles.modalIcon} ${isRefund ? styles.modalIconRefund : styles.modalIconCancel}`}>
            {isRefund ? '↩' : '✕'}
          </div>
          <div>
            <h3 className={styles.modalTitle}>Choose Refund Method</h3>
            <p className={styles.modalSubtitle}>
              How would you like to receive Rs. {refundTotal.toFixed(2)}?
            </p>
          </div>
        </div>

        <div className={styles.stepIndicator}>
          <span className={styles.stepDone}>✓</span>
          <span className={`${styles.stepLine} ${styles.stepLineDone}`} />
          <span className={`${styles.step} ${styles.stepActive}`}>2</span>
        </div>

        {error && <div className={styles.modalError}>{error}</div>}

        <div className={styles.refundMethodList}>
          <label
            className={`${styles.refundMethodCard} ${refundMethod === 'original' ? styles.refundMethodCardActive : ''}`}
            onClick={() => setRefundMethod('original')}
          >
            <div className={styles.refundMethodRadio}>
              <span className={`${styles.radio} ${refundMethod === 'original' ? styles.radioSelected : ''}`} />
            </div>
            <div className={styles.refundMethodIcon}>💳</div>
            <div className={styles.refundMethodInfo}>
              <p className={styles.refundMethodTitle}>Original Payment Method</p>
              <p className={styles.refundMethodDesc}>
                Refund back to the card or payment method used at checkout. Takes 3–5 business days.
              </p>
            </div>
          </label>

          <label
            className={`${styles.refundMethodCard} ${refundMethod === 'store_credit' ? styles.refundMethodCardActive : ''}`}
            onClick={() => setRefundMethod('store_credit')}
          >
            <div className={styles.refundMethodRadio}>
              <span className={`${styles.radio} ${refundMethod === 'store_credit' ? styles.radioSelected : ''}`} />
            </div>
            <div className={styles.refundMethodIcon}>🏷️</div>
            <div className={styles.refundMethodInfo}>
              <p className={styles.refundMethodTitle}>Store Credit</p>
              <p className={styles.refundMethodDesc}>
                Instant credit added to your account. Use it on your next order with no expiry.
              </p>
            </div>
            <span className={styles.refundMethodBadge}>Instant</span>
          </label>
        </div>

        <div className={styles.refundSummaryBox}>
          <div className={styles.refundSummaryRow}>
            <span>Items selected</span>
            <span>{selectedItems.length}</span>
          </div>
          <div className={styles.refundSummaryRow}>
            <span>{isRefund ? 'Refund amount' : 'Cancellation refund'}</span>
            <span className={styles.summaryAmount}>Rs. {refundTotal.toFixed(2)}</span>
          </div>
          <div className={styles.refundSummaryRow}>
            <span>Refund to</span>
            <span>{refundMethod === 'store_credit' ? 'Store Credit' : 'Original Payment'}</span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button className={styles.modalBtnSecondary} onClick={onBack} disabled={loading}>
            ← Back
          </button>
          <button
            className={isRefund ? styles.modalBtnRefund : styles.modalBtnCancel}
            onClick={() => onConfirm(refundMethod)}
            disabled={loading}
          >
            {loading
              ? <><span className={styles.spinnerSm} />{isRefund ? 'Processing...' : 'Cancelling...'}</>
              : isRefund ? 'Confirm Refund' : 'Confirm Cancellation'
            }
          </button>
        </div>
      </div>
    </div>
  );
}

function SuccessModal({ type, refundMethod, refundTotal, count, onClose }) {
  const isRefund = type === 'refund';
  const isStoreCredit = refundMethod === 'store_credit';

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalLarge}>
        <div className={styles.modalHeader}>
          <div className={`${styles.modalIcon} ${styles.modalIconSuccess}`}>✓</div>
          <div>
            <h3 className={styles.modalTitle}>
              {isRefund ? 'Refund Initiated' : 'Items Cancelled'}
            </h3>
            <p className={styles.modalSubtitle}>
              {isStoreCredit
                ? `Rs. ${refundTotal.toFixed(2)} store credit has been added to your account instantly.`
                : `Rs. ${refundTotal.toFixed(2)} will be refunded to your original payment method in 3–5 business days.`
              }
            </p>
          </div>
        </div>

        <div className={styles.successDetail}>
          <div className={styles.successDetailRow}>
            <span>Amount</span>
            <strong>Rs. {refundTotal.toFixed(2)}</strong>
          </div>
          <div className={styles.successDetailRow}>
            <span>Refunded to</span>
            <strong>{isStoreCredit ? '🏷️ Store Credit' : '💳 Original Payment'}</strong>
          </div>
          <div className={styles.successDetailRow}>
            <span>Items</span>
            <strong>{count}</strong>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button className={styles.modalBtnSuccess} onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [lineItems, setLineItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalStep, setModalStep] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [pendingItems, setPendingItems] = useState([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    async function fetchOrder() {
      const orderGid = `gid://shopify/Order/${id}`;
      try {
        const res = await fetch('/api/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: orderGid, method: 'GET' }),
        });
        const data = await res.json();
        setOrder(data);
        setLineItems(data?.lineItems?.edges?.map(e => e.node) || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [id]);

  const removeLineItems = (cancelledIds, pendingPayload) => {
    setLineItems(prev => {
      const updated = prev
        .map(item => {
          if (!cancelledIds.includes(item.id)) return item;
          const sel = pendingPayload.find(p => p.lineItemId === item.id);
          if (!sel) return item;
          const remaining = item.quantity - sel.quantity;
          if (remaining <= 0) return null;
          return { ...item, quantity: remaining };
        })
        .filter(Boolean);
      return updated;
    });
  };

  const openModal = (type) => {
    setModalType(type);
    setModalStep('items');
    setActionError('');
    setPendingItems([]);
    setPendingTotal(0);
  };

  const handleItemsNext = (items, total) => {
    setPendingItems(items);
    setPendingTotal(total);
    setModalStep('method');
  };

  const handleConfirm = async (refundMethod) => {
    setActionLoading(true);
    setActionError('');
    const orderGid = `gid://shopify/Order/${id}`;
    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderGid,
          method: modalType === 'refund' ? 'REFUND' : 'CANCEL',
          lineItems: pendingItems,
          refundMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Something went wrong. Please try again.');
        setActionLoading(false);
        return;
      }

      if (data.cancelledLineItemIds?.length) {
        removeLineItems(data.cancelledLineItemIds, pendingItems);
      }

      setSuccess({
        type: modalType,
        refundMethod,
        refundTotal: pendingTotal,
        count: pendingItems.length,
      });
      setModalStep(null);
      setModalType(null);
    } catch {
      setActionError('Something went wrong. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <span className={styles.spinner} />
        Loading order details...
      </div>
    );
  }

  if (!order) return <div className={styles.loading}>Order not found.</div>;

  const financial = order.displayFinancialStatus?.toLowerCase() || '';
  const fulfillment = order.displayFulfillmentStatus?.toLowerCase() || '';
  const isFulfilled = fulfillment === 'fulfilled';
  const isUnfulfilled = fulfillment === 'unfulfilled';

  return (
    <div className={styles.page}>
      {modalStep === 'items' && !success && (
        <ItemSelectionModal
          type={modalType}
          items={lineItems}
          onNext={handleItemsNext}
          onClose={() => { setModalStep(null); setModalType(null); setActionError(''); }}
        />
      )}

      {modalStep === 'method' && !success && (
        <RefundMethodModal
          type={modalType}
          selectedItems={pendingItems}
          refundTotal={pendingTotal}
          onConfirm={handleConfirm}
          onBack={() => { setModalStep('items'); setActionError(''); }}
          loading={actionLoading}
          error={actionError}
        />
      )}

      {success && (
        <SuccessModal
          type={success.type}
          refundMethod={success.refundMethod}
          refundTotal={success.refundTotal}
          count={success.count}
          onClose={() => setSuccess(null)}
        />
      )}

      <div className={styles.pageHeader}>
        <button onClick={() => router.push('/account')} className={styles.btnBack}>
          ← Back to Account
        </button>
        <div className={styles.pageActions}>
          {isFulfilled && lineItems.length > 0 && (
            <button className={styles.btnRefund} onClick={() => openModal('refund')}>
              ↩ Refund Items
            </button>
          )}
          {isUnfulfilled && lineItems.length > 0 && financial !== 'refunded' && (
            <button className={styles.btnCancelOrder} onClick={() => openModal('cancel')}>
              ✕ Cancel Items
            </button>
          )}
        </div>
      </div>

      <h1 className={styles.orderTitle}>Order {order.name}</h1>

      <div className={styles.statusBar}>
        <div className={styles.statusItem}>
          <label>Order Date</label>
          <span>{new Date(order.processedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>
        <div className={styles.statusItem}>
          <label>Payment</label>
          <span className={`${styles.badge} ${styles[financial]}`}>{order.displayFinancialStatus}</span>
        </div>
        <div className={styles.statusItem}>
          <label>Fulfillment</label>
          <span className={`${styles.badge} ${styles[fulfillment]}`}>{order.displayFulfillmentStatus}</span>
        </div>
        <div className={styles.statusItem}>
          <label>Order Number</label>
          <span>{order.name}</span>
        </div>
      </div>

      <div className={styles.card}>
        <p className={styles.cardTitle}>Items</p>

        {lineItems.length === 0 ? (
          <p className={styles.noItemsMsg}>All items have been cancelled or refunded.</p>
        ) : (
          lineItems.map((item) => (
            <div key={item.id} className={styles.lineItem}>
              <div className={styles.itemImg}>
                <img src={item?.image?.src || item?.variant?.image?.url || '/placeholder.png'} alt={item.title} />
                <span className={styles.qty}>{item.quantity}</span>
              </div>
              <div className={styles.itemInfo}>
                <p className={styles.itemTitle}>{item.title}</p>
                <p className={styles.itemMeta}>Rs. {item.variant?.price} × {item.quantity}</p>
                {item.variantTitle && <span className={styles.itemVariant}>{item.variantTitle}</span>}
              </div>
              <div className={styles.itemPrice}>
                Rs. {(item.variant?.price * item.quantity).toFixed(2)}
              </div>
            </div>
          ))
        )}

        <div className={styles.totals}>
          <div className={styles.totalRow}><span>Subtotal</span><span>Rs. {order.subtotalPriceSet.shopMoney.amount}</span></div>
          <div className={styles.totalRow}><span>Tax</span><span>Rs. {order.totalTaxSet.shopMoney.amount}</span></div>
          <div className={styles.totalRow}><span>Shipping</span><span>Rs. {order.totalShippingPriceSet.shopMoney.amount}</span></div>
          <div className={`${styles.totalRow} ${styles.grandTotal}`}>
            <span>Total</span>
            <span>Rs. {order.totalPriceSet.shopMoney.amount}</span>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <p className={styles.cardTitle}>Delivery</p>
        <div className={styles.addressGrid}>
          <div className={styles.addressBlock}>
            <h4>Shipping Address</h4>
            <p>{order.shippingAddress?.firstName} {order.shippingAddress?.lastName}</p>
            <p>{order.shippingAddress?.address1}</p>
            <p>{order.shippingAddress?.city}, {order.shippingAddress?.province} {order.shippingAddress?.zip}</p>
            <p>{order.shippingAddress?.country}</p>
          </div>
          <div className={styles.addressBlock}>
            <h4>Billing Address</h4>
            <p>{order.billingAddress?.firstName} {order.billingAddress?.lastName}</p>
            <p>{order.billingAddress?.address1}</p>
            <p>{order.billingAddress?.city}, {order.billingAddress?.province} {order.billingAddress?.zip}</p>
            <p>{order.billingAddress?.country}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
