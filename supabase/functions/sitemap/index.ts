import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/xml; charset=utf-8",
};

const BASE_URL = "https://www.babybooom.io";

const staticPages = [
  { loc: "/", changefreq: "daily", priority: "1.0" },
  { loc: "/categories", changefreq: "weekly", priority: "0.9" },
  { loc: "/rechercher", changefreq: "weekly", priority: "0.7" },
  { loc: "/trousseau", changefreq: "weekly", priority: "0.7" },
  { loc: "/liste-naissance", changefreq: "weekly", priority: "0.7" },
  { loc: "/marques", changefreq: "weekly", priority: "0.7" },
  { loc: "/a-propos", changefreq: "monthly", priority: "0.5" },
  { loc: "/service-client", changefreq: "monthly", priority: "0.5" },
  { loc: "/aide", changefreq: "monthly", priority: "0.5" },
  { loc: "/suivi-commande", changefreq: "monthly", priority: "0.4" },
  { loc: "/favoris", changefreq: "weekly", priority: "0.5" },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch active products
    const { data: products, error } = await supabase
      .from("products")
      .select("id, updated_at")
      .eq("is_active", true)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    // Fetch categories
    const { data: categories } = await supabase
      .from("categories")
      .select("slug, created_at")
      .order("sort_order");

    const escapeXml = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
`;

    // Static pages
    for (const page of staticPages) {
      xml += `  <url>
    <loc>${escapeXml(BASE_URL + page.loc)}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>
`;
    }

    // Category pages
    if (categories) {
      for (const cat of categories) {
        xml += `  <url>
    <loc>${escapeXml(BASE_URL + "/categories?cat=" + cat.slug)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    <lastmod>${new Date(cat.created_at).toISOString().split("T")[0]}</lastmod>
  </url>
`;
      }
    }

    // Product pages — canonical SPA URL for browsers, prerender for crawlers
    if (products) {
      for (const product of products) {
        const lastmod = new Date(product.updated_at).toISOString().split("T")[0];
        xml += `  <url>
    <loc>${escapeXml(BASE_URL + "/produit/" + product.id)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
    <lastmod>${lastmod}</lastmod>
  </url>
`;
      }
    }

    xml += `</urlset>`;

    return new Response(xml, {
      status: 200,
      headers: { ...corsHeaders, "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    });
  } catch (err) {
    console.error("Sitemap error:", err);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`, {
      status: 200,
      headers: corsHeaders,
    });
  }
});
