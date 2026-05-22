import { Helmet } from "react-helmet-async";

const SITE_NAME = "Baby Booom Wholesaler";
const BASE_URL = "https://www.babybooom.io";
const DEFAULT_IMAGE = "https://storage.googleapis.com/gpt-engineer-file-uploads/Cz3jOWJrseX4DAXefmU4ECxYzvz1/social-images/social-1774397913320-bab_booom_poto_de_profil_(1).webp";
const DEFAULT_DESCRIPTION = "Baby Booom Wholesaler : boutique en ligne d'articles pour bébé et enfants à Abidjan, Côte d'Ivoire. Trousseau, poussettes, couches, vêtements bébé à prix grossiste. Livraison rapide.";

interface ProductJsonLd {
  price: number;
  currency?: string;
  availability?: "InStock" | "OutOfStock";
  ratingValue?: number;
  reviewCount?: number;
  brand?: string;
  sku?: string;
}

interface SEOProps {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  type?: string;
  product?: ProductJsonLd;
}

const SEO = ({
  title,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  image = DEFAULT_IMAGE,
  type = "website",
  product,
}: SEOProps) => {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Articles bébé en Côte d'Ivoire`;
  const url = `${BASE_URL}${path}`;

  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: title || SITE_NAME,
        description,
        image,
        url,
        ...(product.brand && { brand: { "@type": "Brand", name: product.brand } }),
        ...(product.sku && { sku: product.sku }),
        offers: {
          "@type": "Offer",
          price: product.price,
          priceCurrency: product.currency || "XOF",
          availability: `https://schema.org/${product.availability || "InStock"}`,
          seller: { "@type": "Organization", name: SITE_NAME },
        },
        ...(product.reviewCount && product.reviewCount > 0 && {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingValue,
            reviewCount: product.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }),
      }
    : null;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />

      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="fr_CI" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
};

export default SEO;
