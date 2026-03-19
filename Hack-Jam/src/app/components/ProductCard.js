export default function ProductCard({ product }) {
  const image = product.images.edges[0]?.node;
  const price = product.priceRange.minVariantPrice;

  return (
    <div style={cardStyle}>
      {image && (
        <img
          src={image.url}
          alt={image.altText || product.title}
          style={imageStyle}
        />
      )}

      <h3 style={{ margin: '10px 0' }}>{product.title}</h3>

      <p style={{ fontWeight: 'bold' }}>
        {price.currencyCode} {price.amount}
      </p>

      <button style={buttonStyle}>
        View Product
      </button>
    </div>
  );
}
const cardStyle = {
  border: '1px solid #e5e5e5',
  borderRadius: '8px',
  padding: '16px',
  textAlign: 'center',
};

const imageStyle = {
  width: '100%',
  height: '200px',
  objectFit: 'cover',
  borderRadius: '6px',
};

const buttonStyle = {
  marginTop: '10px',
  padding: '10px',
  width: '100%',
  background: '#000',
  color: '#fff',
  border: 'none',
  cursor: 'pointer',
};
