/** @type {import('next').NextConfig} */

// 设 NEXT_OUTPUT=export 时导出静态站点，交给 FastAPI 一起托管（单服务部署）。
// 不设时保持普通 Next 应用，本地 npm run dev / start 行为不变。
const isExport = process.env.NEXT_OUTPUT === "export";

const nextConfig = isExport
  ? {
      output: "export",
      trailingSlash: true,
      images: { unoptimized: true },
    }
  : {};

export default nextConfig;
