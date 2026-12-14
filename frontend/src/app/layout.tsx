import type { Metadata, Viewport } from 'next';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import Providers from '@/providers/Providers';
import AppHeader from '@/components/common/Header';
import AppFooter from '@/components/common/Footer';
import RouteProgressBar, { RouteMainShell } from '@/components/common/RouteProgressBar';
import FloatingChatWidget from '@/components/common/FloatingChatWidget';
import { AppMotionProvider, BackToTopButton } from '@/components/common/MotionPrimitives';
import './globals.css';

export const metadata: Metadata = {
  title: 'JobNet – Nền tảng kết nối việc làm trực tuyến',
  description: 'Tìm kiếm việc làm nhanh chóng, chính xác với công nghệ AI và dữ liệu phân tích thị trường',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563eb',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AntdRegistry>
          <Providers>
            <AppMotionProvider>
              <RouteProgressBar />
              <AppHeader />
              <RouteMainShell>{children}</RouteMainShell>
              <AppFooter />
              <BackToTopButton />
              <FloatingChatWidget />
            </AppMotionProvider>
          </Providers>
        </AntdRegistry>
      </body>
    </html>
  );
}
