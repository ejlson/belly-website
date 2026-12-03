/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // Static export into out/, the same deploy shape as the Maginhawa site (Cloudflare serves the folder).
  output: "export",
  // No image optimiser runs in a static export; images ship from public/ as-is.
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
