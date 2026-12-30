/**
 * Next/Turbopack 的 Windows 解析边界：通过相对路径桥接已构建的 core dist。
 * Core 源码仍然是 packages/core/src，构建产物由 `npm run build:core` 生成。
 */
export * from "../../../packages/core/dist/index.js";
