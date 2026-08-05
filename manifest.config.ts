import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'smart.ly',
  description: 'Smart, automated lecturer evaluation assistant for GCTU portal',
  version: '1.0.0',
  permissions: ['storage', 'activeTab', 'scripting'],
  action: {
    default_popup: 'index.html',
    default_title: 'smart.ly — Evaluation Assistant',
    default_icon: {
      '16': 'icons/icon16.png',
      '32': 'icons/icon32.png',
      '48': 'icons/icon48.png',
      '128': 'icons/icon128.png',
    },
  },
  icons: {
    '16': 'icons/icon16.png',
    '32': 'icons/icon32.png',
    '48': 'icons/icon48.png',
    '128': 'icons/icon128.png',
  },
  content_scripts: [
    {
      matches: ['https://gctusip.gctu.edu.gh/*'],
      js: ['src/content/index.ts'],
      run_at: 'document_idle',
    },
  ],
})
