import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default defineConfig({plugins:[react(),tailwind()],build:{rollupOptions:{output:{manualChunks(id){if(id.includes('node_modules/react-dom')||id.includes('node_modules/react/'))return 'react';if(id.includes('node_modules/framer-motion')||id.includes('node_modules/motion-'))return 'motion';if(id.includes('node_modules/react-markdown')||id.includes('node_modules/remark-')||id.includes('node_modules/micromark')||id.includes('node_modules/mdast-util')||id.includes('node_modules/hast-util')||id.includes('node_modules/unified'))return 'markdown';}}}}, server:{port:5173,proxy:{'/api':'http://127.0.0.1:3001'}}});
