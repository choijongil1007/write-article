import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// `next dev` 에서도 wrangler 의 로컬 D1 바인딩을 사용할 수 있게 한다.
initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {};

export default nextConfig;
