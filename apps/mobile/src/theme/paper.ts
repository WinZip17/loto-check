import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0f6b52',
    secondary: '#c98912',
    background: '#e8f2ef',
    surface: '#fff9f0',
    surfaceVariant: '#e4efe9',
    onBackground: '#143028',
    onSurface: '#143028',
    onSurfaceVariant: '#4d635a',
    outline: 'rgba(20, 48, 40, 0.18)',
    error: '#e0362b',
  },
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#3dba8f',
    secondary: '#e0b14a',
    background: '#0f1614',
    surface: '#1a2621',
    surfaceVariant: '#24332d',
    onBackground: '#e6f0eb',
    onSurface: '#e6f0eb',
    onSurfaceVariant: '#b7c9c0',
    outline: 'rgba(230, 240, 235, 0.16)',
    error: '#f06a62',
  },
};
