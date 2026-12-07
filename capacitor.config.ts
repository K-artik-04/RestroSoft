import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl = process.env.CAPACITOR_SERVER_URL || 'http://10.0.2.2:3000';

const config: CapacitorConfig = {
  appId: 'com.aivensys.restrosoft',
  appName: 'RestroSoft',
  webDir: 'cap-www',
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith('http://'),
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#050912',
    },
  },
};

export default config;
