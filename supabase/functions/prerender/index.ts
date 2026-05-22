import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "text/html; charset=utf-8",
};

// ── In-memory cache with TTL ──
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_SIZE = 200;

interface CacheEntry {
  html: string;
  status: number;
  createdAt: number;
}

const htmlCache = new Map<string, CacheEntry>();

function getCached(key: string): CacheEntry | null {
  const entry = htmlCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > CACHE_TTL_MS) {
    htmlCache.delete(key);
    return null;
  }
  return entry;
}

function setCache(key: string, html: string, status: number) {
  // Evict oldest entries if cache is full
  if (htmlCache.size >= MAX_CACHE_SIZE) {
    const firstKey = htmlCache.keys().next().value;
    if (firstKey) htmlCache.delete(firstKey);
  }
  htmlCache.set(key, { html, status, createdAt: Date.now() });
}

const BASE_URL = "https://www.babybooom.io";
const SITE_NAME = "Baby Booom Wholesaler";
const DEFAULT_IMAGE = "https://storage.googleapis.com/gpt-engineer-file-uploads/Cz3jOWJrseX4DAXefmU4ECxYzvz1/social-images/social-1774397913320-bab_booom_poto_de_profil_(1).webp";
const DEFAULT_DESCRIPTION = "Baby Booom Wholesaler : boutique en ligne d'articles pour bébé et enfants à Abidjan, Côte d'Ivoire. Trousseau, poussettes, couches, vêtements bébé à prix grossiste. Livraison rapide.";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("fr-FR").format(price) + " FCFA";
}

function buildProductPage(product: Record<string, unknown>, reviewStats: { avg: number; count: number } | null): string {
  const name = escapeHtml(product.name as string);
  const description = escapeHtml((product.description as string) || `Achetez ${product.name} à prix grossiste chez Baby Booom Wholesaler à Abidjan.`);
  const image = (product.images as string[])?.[0] || DEFAULT_IMAGE;
  const url = `${BASE_URL}/produit/${product.id}`;
  const price = product.sale_price || product.flash_sale_price || product.price;
  const originalPrice = product.original_price || product.price;
  const title = `${name} | ${SITE_NAME}`;
  const stock = (product.stock as number) > 0 ? "InStock" : "OutOfStock";

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || description,
    image,
    url,
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: "XOF",
      availability: `https://schema.org/${stock}`,
      seller: { "@type": "Organization", name: SITE_NAME },
    },
  };

  if (product.brand_name) {
    jsonLd.brand = { "@type": "Brand", name: product.brand_name };
  }

  if (reviewStats && reviewStats.count > 0) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: reviewStats.avg,
      reviewCount: reviewStats.count,
      bestRating: 5,
      worstRating: 1,
    };
  }

  // Build category breadcrumb
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: BASE_URL },
      { "@type": "ListItem", position: 2, name: "Produits", item: `${BASE_URL}/categories` },
      { "@type": "ListItem", position: 3, name: product.name, item: url },
    ],
  };

  // Build all product images for gallery
  const images = (product.images as string[]) || [];
  const imageGalleryHtml = images.map((img: string, i: number) =>
    `<img src="${escapeHtml(img)}" alt="${name} - image ${i + 1}" width="400" height="400" loading="${i === 0 ? 'eager' : 'lazy'}" />`
  ).join("\n      ");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${escapeHtml(url)}" />
  <meta name="robots" content="index, follow" />

  <meta property="og:type" content="product" />
  <meta property="og:url" content="${escapeHtml(url)}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:width" content="800" />
  <meta property="og:image:height" content="800" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:locale" content="fr_CI" />
  <meta property="product:price:amount" content="${price}" />
  <meta property="product:price:currency" content="XOF" />
  <meta property="product:availability" content="${stock === 'InStock' ? 'in stock' : 'out of stock'}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />

  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <script type="application/ld+json">${JSON.stringify(breadcrumbLd)}</script>

  <meta http-equiv="refresh" content="0;url=${escapeHtml(url)}" />
</head>
<body>
  <header>
    <nav aria-label="Fil d'Ariane">
      <a href="${BASE_URL}">Accueil</a> &gt;
      <a href="${BASE_URL}/categories">Produits</a> &gt;
      <span>${name}</span>
    </nav>
    <h1>${name}</h1>
  </header>
  <main>
    <article itemscope itemtype="https://schema.org/Product">
      <meta itemprop="name" content="${name}" />
      <meta itemprop="description" content="${description}" />
      <meta itemprop="url" content="${escapeHtml(url)}" />
      ${product.brand_name ? `<meta itemprop="brand" content="${escapeHtml(product.brand_name as string)}" />` : ''}
      
      <section aria-label="Images du produit">
        ${imageGalleryHtml || `<img src="${escapeHtml(image)}" alt="${name}" width="400" height="400" />`}
      </section>

      <section aria-label="Informations produit">
        <p><strong>Prix :</strong> <span itemprop="offers" itemscope itemtype="https://schema.org/Offer">
          <meta itemprop="priceCurrency" content="XOF" />
          <meta itemprop="availability" content="https://schema.org/${stock}" />
          <span itemprop="price" content="${price}">${formatPrice(price as number)}</span>
        </span></p>
        ${(originalPrice as number) > (price as number) ? `<p><s>Prix original : ${formatPrice(originalPrice as number)}</s></p>` : ''}
        ${product.discount_percent ? `<p>Remise : -${product.discount_percent}%</p>` : ''}
        <p>Disponibilité : ${stock === 'InStock' ? 'En stock' : 'Rupture de stock'}</p>
      </section>

      <section aria-label="Description">
        <h2>Description</h2>
        <div itemprop="description">${escapeHtml((product.description as string) || '')}</div>
      </section>

      ${reviewStats && reviewStats.count > 0 ? `
      <section aria-label="Avis clients">
        <h2>Avis clients</h2>
        <p>Note moyenne : ${reviewStats.avg.toFixed(1)}/5 (${reviewStats.count} avis)</p>
      </section>` : ''}
    </article>

    <p><a href="${escapeHtml(url)}">Voir ce produit sur Baby Booom</a></p>
  </main>
  <footer>
    <p>&copy; ${new Date().getFullYear()} ${SITE_NAME} — Abidjan, Côte d'Ivoire</p>
    <nav>
      <a href="${BASE_URL}/categories">Catégories</a> |
      <a href="${BASE_URL}/a-propos">À propos</a> |
      <a href="${BASE_URL}/service-client">Service Client</a> |
      <a href="${BASE_URL}/aide">Aide</a>
    </nav>
  </footer>
</body>
</html>`;
}

function buildStaticPage(title: string, description: string, path: string): string {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const url = `${BASE_URL}${path}`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(url)}" />
  <meta name="robots" content="index, follow" />

  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escapeHtml(url)}" />
  <meta property="og:title" content="${escapeHtml(fullTitle)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${DEFAULT_IMAGE}" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:locale" content="fr_CI" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${DEFAULT_IMAGE}" />

  <meta http-equiv="refresh" content="0;url=${escapeHtml(url)}" />
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
  <p><a href="${escapeHtml(url)}">Visiter ${escapeHtml(title)} sur Baby Booom</a></p>
  <footer><p>&copy; ${new Date().getFullYear()} ${SITE_NAME}</p></footer>
</body>
</html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.searchParams.get("path") || "/";
    const catSlug = url.searchParams.get("cat");
    const cacheKey = catSlug ? `${path}?cat=${catSlug}` : path;

    // Check cache first
    const cached = getCached(cacheKey);
    if (cached) {
      return new Response(cached.html, {
        status: cached.status,
        headers: { ...corsHeaders, "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Cache": "HIT" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Product page: /produit/:id
    const productMatch = path.match(/^\/produit\/([a-f0-9-]{36})$/);
    if (productMatch) {
      const productId = productMatch[1];

      const [productRes, reviewRes] = await Promise.all([
        supabase.from("products").select("*").eq("id", productId).eq("is_active", true).single(),
        supabase.from("reviews").select("rating").eq("product_id", productId).eq("is_approved", true),
      ]);

      if (productRes.error || !productRes.data) {
        const html = buildStaticPage("Produit introuvable", DEFAULT_DESCRIPTION, "/");
        return new Response(html, { status: 404, headers: corsHeaders });
      }

      let reviewStats: { avg: number; count: number } | null = null;
      if (reviewRes.data && reviewRes.data.length > 0) {
        const ratings = reviewRes.data.map((r: { rating: number }) => r.rating);
        reviewStats = {
          avg: ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length,
          count: ratings.length,
        };
      }

      const html = buildProductPage(productRes.data, reviewStats);
      setCache(cacheKey, html, 200);
      return new Response(html, {
        status: 200,
        headers: { ...corsHeaders, "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Cache": "MISS" },
      });
    }

    // Static pages
    const staticPages: Record<string, { title: string; description: string }> = {
      "/": { title: "Baby Booom — Boutique bébé N°1 en Côte d'Ivoire", description: DEFAULT_DESCRIPTION },
      "/categories": { title: "Catégories", description: "Explorez toutes les catégories d'articles pour bébé chez Baby Booom Wholesaler." },
      "/rechercher": { title: "Rechercher", description: "Recherchez parmi des centaines d'articles bébé sur Baby Booom Wholesaler." },
      "/trousseau": { title: "Trousseau Bébé", description: "Composez le trousseau parfait pour votre bébé à prix grossiste." },
      "/liste-naissance": { title: "Liste de Naissance", description: "Créez votre liste de naissance en ligne chez Baby Booom Wholesaler." },
      "/marques": { title: "Nos Marques", description: "Découvrez toutes les marques bébé disponibles chez Baby Booom Wholesaler." },
      "/a-propos": { title: "À propos", description: "Baby Booom Wholesaler : votre boutique d'articles bébé à Abidjan." },
      "/service-client": { title: "Service Client", description: "Contactez le service client Baby Booom Wholesaler." },
      "/aide": { title: "Centre d'aide", description: "FAQ et aide pour vos achats sur Baby Booom Wholesaler." },
      "/suivi-commande": { title: "Suivi de commande", description: "Suivez l'état de votre commande Baby Booom en temps réel." },
    };

    const page = staticPages[path];
    if (page) {
      const html = buildStaticPage(page.title, page.description, path);
      setCache(cacheKey, html, 200);
      return new Response(html, {
        status: 200,
        headers: { ...corsHeaders, "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Cache": "MISS" },
      });
    }

    // Category page: /categories?cat=slug
    if (path === "/categories" && catSlug) {
      const { data: cat } = await supabase.from("categories").select("name").eq("slug", catSlug).single();
      const catName = cat?.name || catSlug;
      const html = buildStaticPage(`${catName}`, `Découvrez les articles ${catName} chez Baby Booom Wholesaler à Abidjan.`, `/categories?cat=${catSlug}`);
      setCache(cacheKey, html, 200);
      return new Response(html, {
        status: 200,
        headers: { ...corsHeaders, "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Cache": "MISS" },
      });
    }

    // Fallback
    return new Response(buildStaticPage("Baby Booom", DEFAULT_DESCRIPTION, "/"), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err) {
    console.error("Prerender error:", err);
    return new Response(buildStaticPage("Baby Booom", DEFAULT_DESCRIPTION, "/"), {
      status: 200,
      headers: corsHeaders,
    });
  }
});
