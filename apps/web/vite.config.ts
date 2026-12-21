import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The C# API (dotnet run in apps/api). Same origin, so the login cookie just works.
    proxy: { '/api': 'http://localhost:5085' },
  },
});
