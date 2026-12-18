import {defineConfig} from 'vite'
export default defineConfig({
  // The static frontend loads its content with a top-level await.
  build:{target:'es2022',outDir:process.env.OUT_DIR||'node_modules/.portfolio-client',emptyOutDir:true,
    rollupOptions:{input:{portfolio:'index.html',studio:'admin.html'}}}
})
