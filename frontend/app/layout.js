import '../styles/globals.css';
import Providers from './Providers';

export const metadata = {
  title: 'Church Management',
  description: 'Church management system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
