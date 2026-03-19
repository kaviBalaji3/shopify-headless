import { NextResponse } from 'next/server';

const SHOPIFY_DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN;
const ADMIN_TOKEN = process.env.NEXT_ADMIN_ACCESS_TOKEN;

async function adminGraphQL(query, variables = {}) {
  const res = await fetch(`https://${SHOPIFY_DOMAIN}/admin/api/2026-01/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': ADMIN_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}

async function adminREST(path) {
  const res = await fetch(`https://${SHOPIFY_DOMAIN}/admin/api/2026-01${path}`, {
    headers: {
      'X-Shopify-Access-Token': ADMIN_TOKEN,
      'Content-Type': 'application/json',
    },
  });
  return res.json();
}

async function getOriginalTransactionId(numericOrderId) {
  const data = await adminREST(`/orders/${numericOrderId}/transactions.json`);
  const transactions = data?.transactions || [];
  const sale = transactions.find(
    t => t.kind === 'sale' || t.kind === 'capture' || t.kind === 'authorization'
  );
  return sale?.id || null;
}

function extractNumericId(gid) {
  return gid.split('/').pop();
}

export async function POST(req) {
  try {
    if (!SHOPIFY_DOMAIN || !ADMIN_TOKEN) {
      return NextResponse.json({ error: 'Missing Shopify credentials' }, { status: 500 });
    }

    const body = await req.json();
    const { method = 'GET', orderId, lineItems = [], refundMethod = 'original' } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    const numericOrderId = extractNumericId(orderId);

    if (method === 'GET') {
      const data = await adminGraphQL(
        `query getOrder($id: ID!) {
          order(id: $id) {
            id name processedAt
            displayFinancialStatus displayFulfillmentStatus
            totalPriceSet { shopMoney { amount currencyCode } }
            totalTaxSet { shopMoney { amount } }
            subtotalPriceSet { shopMoney { amount } }
            totalShippingPriceSet { shopMoney { amount } }
            shippingAddress { firstName lastName address1 address2 city province zip country }
            billingAddress { firstName lastName address1 address2 city province zip country }
            lineItems(first: 50) {
              edges {
                node {
                  id title quantity variantTitle
                  image { src }
                  variant { price image { url altText } }
                }
              }
            }
          }
        }`,
        { id: orderId }
      );

      if (!data?.data?.order) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }

      return NextResponse.json(data.data.order);
    }

    if (method === 'REFUND' || method === 'CANCEL') {
      if (!lineItems.length) {
        return NextResponse.json({ error: 'No items selected' }, { status: 400 });
      }

      const orderData = await adminGraphQL(
        `query getOrderInfo($id: ID!) {
          order(id: $id) {
            id
            totalPriceSet { shopMoney { amount currencyCode } }
            lineItems(first: 50) {
              edges { node { id quantity variant { price } } }
            }
          }
        }`,
        { id: orderId }
      );

      const orderInfo = orderData?.data?.order;
      if (!orderInfo) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }

      const priceMap = {};
      orderInfo.lineItems.edges.forEach(({ node }) => {
        priceMap[node.id] = parseFloat(node.variant?.price || 0);
      });

      const refundAmount = lineItems
        .reduce((sum, item) => sum + (priceMap[item.lineItemId] || 0) * item.quantity, 0)
        .toFixed(2);

      const currencyCode = orderInfo.totalPriceSet.shopMoney.currencyCode;

      const isFullCancel =
        method === 'CANCEL' &&
        lineItems.length >= orderInfo.lineItems.edges.length &&
        lineItems.every(sel => {
          const orig = orderInfo.lineItems.edges.find(e => e.node.id === sel.lineItemId);
          return orig && sel.quantity >= orig.node.quantity;
        });

      if (isFullCancel && refundMethod === 'original') {
        const cancelData = await adminGraphQL(
          `mutation orderCancel($orderId: ID!, $reason: OrderCancelReason!, $notifyCustomer: Boolean!, $refund: Boolean!, $restock: Boolean!) {
            orderCancel(orderId: $orderId, reason: $reason, notifyCustomer: $notifyCustomer, refund: $refund, restock: $restock) {
              orderCancelUserErrors { field message code }
              job { id done }
            }
          }`,
          { orderId, reason: 'CUSTOMER', notifyCustomer: true, refund: true, restock: false }
        );

        const errors = cancelData?.data?.orderCancel?.orderCancelUserErrors;
        if (errors?.length > 0) {
          return NextResponse.json({ error: errors[0].message }, { status: 400 });
        }

        return NextResponse.json({
          success: true,
          fullCancel: true,
          refundMethod: 'original',
          cancelledLineItemIds: lineItems.map(i => i.lineItemId),
        });
      }

      const refundLineItems = lineItems.map(item => ({
        lineItemId: item.lineItemId,
        quantity: item.quantity,
        restockType: 'NO_RESTOCK',
      }));

      let transaction;

      if (refundMethod === 'store_credit') {
        transaction = {
          orderId,
          kind: 'REFUND',
          amount: refundAmount,
          gateway: 'store-credit',
        };
      } else {
        const parentId = await getOriginalTransactionId(numericOrderId);

        if (!parentId) {
          return NextResponse.json(
            { error: 'Could not find original payment transaction to refund.' },
            { status: 400 }
          );
        }

        transaction = {
          orderId,
          kind: 'REFUND',
          amount: refundAmount,
          parentId: String(parentId),
        };
      }

      const refundData = await adminGraphQL(
        `mutation refundCreate($input: RefundInput!) {
          refundCreate(input: $input) {
            refund { id createdAt }
            userErrors { field message }
          }
        }`,
        {
          input: {
            orderId,
            notify: true,
            note:
              refundMethod === 'store_credit'
                ? `${method === 'CANCEL' ? 'Cancellation' : 'Refund'} as store credit — requested by customer`
                : `${method === 'CANCEL' ? 'Cancellation' : 'Refund'} to original payment — requested by customer`,
            shipping: { fullRefund: false },
            refundLineItems,
            transactions: [transaction],
          },
        }
      );

      const errors = refundData?.data?.refundCreate?.userErrors;
      if (errors?.length > 0) {
        return NextResponse.json({ error: errors[0].message }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        fullCancel: false,
        refundMethod,
        refundAmount,
        currencyCode,
        refundId: refundData?.data?.refundCreate?.refund?.id,
        cancelledLineItemIds: lineItems.map(i => i.lineItemId),
      });
    }

    return NextResponse.json({ error: 'Invalid method' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
