import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jozsef.inspectaapp',
  appName: 'InspectaApp',
  webDir: 'www',
  server: {
    // El backend usa http, asi que Android debe permitir trafico sin cifrar
    cleartext: true,
    androidScheme: 'http',
  },
};

export default config;
