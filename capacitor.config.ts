import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.snaprecall.app',
  appName: 'SnapRecall',
  webDir: 'dist',
  android: {
    backgroundColor: '#F7F9FC',
    allowMixedContent: true,
    adjustMarginsForEdgeToEdge: 'force',
  },
  // Optional: Uncomment below after deploying to Vercel if you want the installed .apk
  // to auto-update whenever you push changes to the website (Live-URL mode):
  // server: {
  //   url: 'https://snaprecall.vercel.app',
  //   cleartext: false,
  // },
};

export default config;
