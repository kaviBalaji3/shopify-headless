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
    if (!process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN || !STOREFRONT_TOKEN) {
      return NextResponse.json({ error: 'Missing Shopify credentials' }, { status: 500 });
    }

    const { accessToken, method, customer } = await req.json();

    if (method === 'COUNTRIES') {
      const data = await shopify(`query {
        localization {
          availableCountries {
            isoCode 
            name
            currency { isoCode }
          }
        }
      }`);

      return NextResponse.json({
        countries: data?.data?.localization?.availableCountries || [],
      });
    }

    if (!accessToken) {
      return NextResponse.json({ error: 'Missing access token' }, { status: 400 });
    }

    if (method === 'GET') {
      const data = await shopify(
        `query getCustomer($customerAccessToken: String!) {
          customer(customerAccessToken: $customerAccessToken) {
            firstName lastName email phone
          }
        }`,
        { customerAccessToken: accessToken }
      );

      return NextResponse.json({ customer: data?.data?.customer });
    }

    if (method === 'UPDATE') {
      const cleanCustomer = { ...customer };

      if (cleanCustomer.phone) {
        cleanCustomer.phone = cleanCustomer.phone
          .replace(/\s+/g, '')
          .replace(/-/g, '')
          .replace(/[()]/g, '');
      }

      const data = await shopify(
        `mutation customerUpdate($customerAccessToken: String!, $customer: CustomerUpdateInput!) {
          customerUpdate(customerAccessToken: $customerAccessToken, customer: $customer) {
            customer { firstName lastName email phone }
            userErrors { field message }
          }
        }`,
        { customerAccessToken: accessToken, customer: cleanCustomer }
      );

      const errors = data?.data?.customerUpdate?.userErrors;
      if (errors?.length > 0) {
        return NextResponse.json({ error: errors }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        customer: data?.data?.customerUpdate?.customer,
      });
    }

    return NextResponse.json({ error: 'Invalid method' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
