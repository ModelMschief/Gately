import type { APIRoute } from "astro";
import { CHAIN_REGISTRY } from "@gately/shared";

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site?.toString() ?? "https://gately.top").replace(/\/+$/, "");
  const lastmod = "2026-12-04";

  const staticPaths = [
    { path: "/", priority: "1.0", changefreq: "weekly" },
    { path: "/docs", priority: "0.9", changefreq: "weekly" },
    { path: "/research", priority: "0.9", changefreq: "weekly" },
    { path: "/research/multi-chain-payment-architecture", priority: "0.9", changefreq: "monthly" },
    { path: "/contact", priority: "0.7", changefreq: "monthly" },
    { path: "/compare/nowpayments", priority: "0.8", changefreq: "monthly" },
    { path: "/compare/cryptomus", priority: "0.8", changefreq: "monthly" },
    { path: "/compare/btcpay", priority: "0.8", changefreq: "monthly" },
    { path: "/use-cases/telegram-ton-payments", priority: "0.8", changefreq: "monthly" },
    { path: "/use-cases/saas-usdt-billing", priority: "0.8", changefreq: "monthly" },
  ];

  const chainPaths = CHAIN_REGISTRY.map((chain) => ({
    path: `/${chain.seoSlug}`,
    priority: "0.8",
    changefreq: "monthly",
  }));

  const urls = [...staticPaths, ...chainPaths]
    .map(
      ({ path, priority, changefreq }) => `  <url>
    <loc>${baseUrl}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};
