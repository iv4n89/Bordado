import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.iv4n89.puntadas',
  appName: 'Puntadas',
  webDir: 'dist',
  android: {
    // Android 15 dibuja bajo la barra de estado: deja márgenes para que no tape la cabecera
    adjustMarginsForEdgeToEdge: 'force',
    backgroundColor: '#f8f5ef',
  },
};

export default config;
