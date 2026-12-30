import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(process.cwd(), "../..")
  },
  experimental: {
    // 受限沙箱禁止 child_process/fork；构建 worker 改用线程（Next 16 支持的选项）。
    workerThreads: true,
    cpus: 1
  },
  typescript: {
    // 受限沙箱里 Next 启动 tsc 子进程会被拦截；默认严格，验证时先 npm run typecheck，
    // 再以 NEXT_SKIP_TYPECHECK=1 运行 build。
    ignoreBuildErrors: process.env.NEXT_SKIP_TYPECHECK === "1"
  }
};

export default nextConfig;
