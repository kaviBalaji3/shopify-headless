import { NextResponse } from 'next/server';

const SHOPIFY_URL = `https://${process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN}/api/2026-01/graphql.json`;
const STOREFRONT_TOKEN = process.env.NEXT_PUBLIC_STOREFRONT_ACCESS_TOKEN;

export async function POST(req) {
  try {
    if (!process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN || !STOREFRONT_TOKEN) {
      return NextResponse.json({ error: 'Missing Shopify credentials' }, { status: 500 });
    }

    const { accessToken } = await req.json();

    if (!accessToken) {
      return NextResponse.json({ error: 'Missing access token' }, { status: 400 });
    }

    const res = await fetch(SHOPIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
      },
      body: JSON.stringify({
        query: `query getCustomer($token: String!) {
          customer(customerAccessToken: $token) {
            id firstName lastName email phone
            orders(first: 50, sortKey: PROCESSED_AT, reverse: true) {
              edges {
                node {
                  id name processedAt
                  financialStatus fulfillmentStatus
                  totalPrice { amount currencyCode }
                }
              }
            }
          }
        }`,
        variables: { token: accessToken },
      }),
    });

    const result = await res.json();
    const data = result.data;

    if (!data?.customer) {
      return NextResponse.json({ customer: null });
    }

    return NextResponse.json({
      customer: data.customer,
      orders: data.customer.orders.edges.map((e) => e.node),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
