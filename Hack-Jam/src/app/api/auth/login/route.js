import { NextResponse } from 'next/server';

const SHOPIFY_URL = `https://${process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN}/api/2026-01/graphql.json`;
const STOREFRONT_TOKEN = process.env.NEXT_PUBLIC_STOREFRONT_ACCESS_TOKEN;

async function shopify(query, variables = {}) {
  const res = await fetch(SHOPIFY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}

export async function POST(req) {
  try {
    const { email, password } = await req.json();

    const loginData = await shopify(
      `mutation customerAccessTokenCreate($input: CustomerAccessTokenCreateInput!) {
        customerAccessTokenCreate(input: $input) {
          customerAccessToken { accessToken expiresAt }
          customerUserErrors { message }
        }
      }`,
      { input: { email, password } }
    );

    const accessToken = loginData?.data?.customerAccessTokenCreate?.customerAccessToken?.accessToken;
    if (!accessToken) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const customerData = await shopify(
      `query getCustomer($token: String!) {
        customer(customerAccessToken: $token) {
          id firstName lastName email
        }
      }`,
      { token: accessToken }
    );

    return NextResponse.json({ accessToken, customer: customerData?.data?.customer });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
