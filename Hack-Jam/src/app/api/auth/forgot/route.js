import { NextResponse } from 'next/server';

const SHOPIFY_URL = `https://${process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN}/api/2026-01/graphql.json`;
const STOREFRONT_TOKEN = process.env.NEXT_PUBLIC_STOREFRONT_ACCESS_TOKEN;

export async function POST(req) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email is required.' }, { status: 400 });

    const res = await fetch(SHOPIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
      },
      body: JSON.stringify({
        query: `mutation customerRecover($email: String!) {
          customerRecover(email: $email) {
            customerUserErrors { message }
          }
        }`,
        variables: { email },
      }),
    });

    const data = await res.json();
    const errors = data?.data?.customerRecover?.customerUserErrors || [];
    if (errors.length > 0) {
      return NextResponse.json({ error: errors[0].message || 'Something went wrong.' }, { status: 400 });
    }

    return NextResponse.json({ message: 'Reset link has been sent to your email.' });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
