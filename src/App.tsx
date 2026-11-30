import { Navigate, Route, Routes } from 'react-router-dom';
import IntelItemsPage from '@/pages/workbench/intel/items';

export default function App() {
  return (
    <Routes>
      <Route path="/workbench/intel/items" element={<IntelItemsPage />} />
      <Route path="*" element={<Navigate to="/workbench/intel/items" replace />} />
    </Routes>
  );
}
