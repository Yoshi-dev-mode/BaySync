import './globals.css';

export const metadata = {
  title: 'BaySync | Bay information for bus operators and riders',
  description: 'Explore the BaySync two-bay passenger app pilot for Batangas City Grand Terminal.',
};

export const viewport = { themeColor: '#edeee7' };

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
