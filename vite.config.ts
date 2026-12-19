import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' позволяет открывать сборку и из корня домена, и из подкаталога
// (например, https://<user>.github.io/<repo>/), не привязываясь к хостингу.
export default defineConfig({
  base: './',
  plugins: [react()],
});
