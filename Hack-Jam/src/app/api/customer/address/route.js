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
      return NextResponse.json({ error: 'Missing Storefront API credentials' }, { status: 500 });
    }

    const { accessToken, address, method } = await req.json();

    if (!accessToken || !method) {
      return NextResponse.json({ error: 'accessToken and method are required' }, { status: 400 });
    }

    if (method === 'GET') {
      const data = await shopify(
        `query getCustomer($customerAccessToken: String!) {
          customer(customerAccessToken: $customerAccessToken) {
            addresses(first: 50) {
              nodes {
                id firstName lastName company
                address1 address2 city province zip country phone
              }
            }
            defaultAddress { id }
          }
        }`,
        { customerAccessToken: accessToken }
      );

      if (data.errors) {
        return NextResponse.json({ error: 'GraphQL errors', details: data.errors }, { status: 400 });
      }

      return NextResponse.json({
        addresses: data?.data?.customer?.addresses?.nodes || [],
        defaultAddressId: data?.data?.customer?.defaultAddress?.id || null,
      });
    }

    if (method === 'CREATE') {
      const data = await shopify(
        `mutation customerAddressCreate($customerAccessToken: String!, $address: MailingAddressInput!) {
          customerAddressCreate(customerAccessToken: $customerAccessToken, address: $address) {
            customerAddress { id }
            userErrors { field message }
          }
        }`,
        { customerAccessToken: accessToken, address }
      );

      const errors = data?.data?.customerAddressCreate?.userErrors;
      if (errors?.length > 0) {
        return NextResponse.json({ error: errors }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        addressId: data?.data?.customerAddressCreate?.customerAddress?.id,
      });
    }

    if (method === 'UPDATE') {
      const { id, ...addressInput } = address;

      const data = await shopify(
        `mutation customerAddressUpdate($customerAccessToken: String!, $id: ID!, $address: MailingAddressInput!) {
          customerAddressUpdate(customerAccessToken: $customerAccessToken, id: $id, address: $address) {
            customerAddress { id }
            userErrors { field message }
          }
        }`,
        { customerAccessToken: accessToken, id, address: addressInput }
      );

      const errors = data?.data?.customerAddressUpdate?.userErrors;
      if (errors?.length > 0) {
        return NextResponse.json({ error: errors }, { status: 400 });
      }

      return NextResponse.json({ success: true });
    }

    if (method === 'DELETE') {
      const data = await shopify(
        `mutation customerAddressDelete($customerAccessToken: String!, $id: ID!) {
          customerAddressDelete(customerAccessToken: $customerAccessToken, id: $id) {
            userErrors { field message }
          }
        }`,
        { customerAccessToken: accessToken, id: address.id }
      );

      const errors = data?.data?.customerAddressDelete?.userErrors;
      if (errors?.length > 0) {
        return NextResponse.json({ error: errors }, { status: 400 });
      }

      return NextResponse.json({ success: true });
    }

    if (method === 'SET_DEFAULT') {
      const data = await shopify(
        `mutation customerDefaultAddressUpdate($customerAccessToken: String!, $addressId: ID!) {
          customerDefaultAddressUpdate(customerAccessToken: $customerAccessToken, addressId: $addressId) {
            customer { defaultAddress { id } }
            userErrors { field message }
          }
        }`,
        { customerAccessToken: accessToken, addressId: address.id }
      );

      const errors = data?.data?.customerDefaultAddressUpdate?.userErrors;
      if (errors?.length > 0) {
        return NextResponse.json({ error: errors }, { status: 400 });
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid method' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
  }
}
