export async function shopifyFetch(query, variables = {}, customerToken) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Shopify-Storefront-Access-Token':
      process.env.NEXT_PUBLIC_STOREFRONT_ACCESS_TOKEN,
  };

  if (customerToken) {
    headers['Authorization'] = `Bearer ${customerToken}`;
  }

  const res = await fetch(
    `https://${process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN}/api/${process.env.NEXT_PUBLIC_SHOPIFY_API_VERSION}/graphql.json`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
    }
  );

  return res.json();
}
