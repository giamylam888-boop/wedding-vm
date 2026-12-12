import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, Link } from 'react-router';
import './index.css';
import { PublicPage } from './pages/PublicPage';

const AdminApp = lazy(() => import('./editor/AdminApp'));

function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-[#FFFCF8] text-[#514944]">
      <h1 className="font-serif text-3xl">Không tìm thấy trang</h1>
      <Link to="/" className="text-sm underline">
        Về trang thiệp
      </Link>
    </div>
  );
}

const loader = <div className="flex min-h-svh items-center justify-center bg-[#faf7f5] text-sm text-stone-500">Đang tải trình chỉnh sửa…</div>;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicPage />} />
        <Route path="/invite/:token" element={<PublicPage />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={loader}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route
          path="/editor/*"
          element={
            <Suspense fallback={loader}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
