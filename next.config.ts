import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;

// npm run dev에서도 D1·R2를 쓸 수 있게 로컬 에뮬레이터(.wrangler/)를 연결한다
initOpenNextCloudflareForDev();
