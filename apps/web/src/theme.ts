import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'teal',
  fontFamily: 'Manrope, sans-serif',
  headings: {
    fontFamily: 'Unbounded, Manrope, sans-serif',
    fontWeight: '600',
  },
  defaultRadius: 'md',
  colors: {
    signalRed: ['#fff1f0', '#ffd4d1', '#ffa8a2', '#ff7a71', '#f54f44', '#e0362b', '#c2281f', '#9f1f18', '#7d1914', '#5c120e'],
    signalYellow: ['#fff9eb', '#ffefc6', '#ffe08a', '#ffcd4d', '#f5b820', '#d99a0d', '#b37a0a', '#8c5c0c', '#66440d', '#402908'],
    signalGreen: ['#ecfaf3', '#d0f2e1', '#a3e5c4', '#6fd4a3', '#3fbe82', '#2a9f68', '#1f7f53', '#186342', '#134c33', '#0d3423'],
  },
});
