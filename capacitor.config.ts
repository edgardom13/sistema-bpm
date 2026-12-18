import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.inovaq360.bpm',
  appName: 'inovaq360',
  webDir: 'www',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      backgroundColor: '#0C121E',
      style: 'DARK'
    },
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#3C50E0',
      showSpinner: true,
      spinnerColor: '#FFFFFF',
      spinnerStyle: 'small'
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#FF8000',
      sound: 'beep.wav'
    }
  }
};

export default config;