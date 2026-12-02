/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pg", "pdfjs-dist", "firebase-admin", "unpdf", "heic-convert"],
  experimental: { serverActions: { bodySizeLimit: "30mb" } },
};
export default nextConfig;
