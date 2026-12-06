import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';

/**
 * Transformers.js falls back to a jsDelivr URL for ONNX Runtime if no local path
 * is set. We always set one, but strip the CDN string anyway so the package
 * provably contains no remote-code location (Chrome Web Store MV3 policy).
 */
function noRemoteRuntime(): Plugin {
  return {
    name: 'deskbuddy:no-remote-runtime',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('@huggingface/transformers')) return null;
      return code.replaceAll('https://cdn.jsdelivr.net/npm/', '/__no_remote__/');
    },
  };
}

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  imports: false,
  manifest: {
    name: 'DeskBuddy: move, rest your eyes, drink water',
    short_name: 'DeskBuddy',
    description:
      'Gentle, quiet reminders to move, rest your eyes and drink water. Everything stays on your device.',
    permissions: ['alarms', 'storage', 'notifications', 'idle', 'offscreen'],
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
    },
    action: { default_title: 'DeskBuddy' },
    icons: {
      16: '/icons/16.png',
      32: '/icons/32.png',
      48: '/icons/48.png',
      128: '/icons/128.png',
    },
  },
  vite: () => ({
    plugins: [tailwindcss(), noRemoteRuntime()],
    resolve: {
      // Transformers.js imports the WebGPU build of ONNX Runtime. We only need the
      // plain WASM (CPU) build, which is about half the size and works everywhere.
      alias: { 'onnxruntime-web/webgpu': 'onnxruntime-web/wasm' },
    },
    build: { chunkSizeWarningLimit: 2000 },
  }),
});
