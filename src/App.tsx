import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from '@/components/Layout'
import DashboardPage from '@/pages/DashboardPage'
import MapPage from '@/pages/MapPage'
import InspectionsPage from '@/pages/InspectionsPage'
import DefectsPage from '@/pages/DefectsPage'
import TwinPage from '@/pages/TwinPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/inspections" element={<InspectionsPage />} />
          <Route path="/defects" element={<DefectsPage />} />
          <Route path="/twin" element={<TwinPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
