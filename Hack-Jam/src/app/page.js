import { shopifyFetch } from '../lib/shopify';
import ProductCard from './components/ProductCard';

export default async function HomePage() {
  const query = `
    {
      products(first: 8) {
        edges {
          node {
            id
            title
            handle
            images(first: 1) {
              edges {
                node {
                  url
                  altText
                }
              }
            }
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  `;

  const data = await shopifyFetch(query);
  
  const products = data.data.products.edges;

  return (
    <main style={{ padding: '24px' }}>
      <h1>Products</h1>

      <div style={gridStyle}>
        {products.map(({ node }) => (
          <ProductCard key={node.id} product={node} />
        ))}
      </div>
    </main>
  );
}

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  gap: '20px',
};