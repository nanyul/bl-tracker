import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout, AuthLayout } from './components/layout/Layout'
import { ProtectedRoute, GuestRoute } from './components/auth/ProtectedRoute'
import { Dashboard } from './pages/Dashboard'
import { Library } from './pages/Library'
import { Search } from './pages/Search'
import { ManhwaDetail } from './pages/ManhwaDetail'
import { Favorites } from './pages/Favorites'
import { Stats } from './pages/Stats'
import { Notifications } from './pages/Notifications'
import { Settings } from './pages/Settings'
import { Login } from './pages/Login'
import { Register } from './pages/Register'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/library" element={<ProtectedRoute><Library /></ProtectedRoute>} />
        <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
        <Route path="/stats" element={<ProtectedRoute><Stats /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
        <Route path="/manhwa/:id" element={<ProtectedRoute><ManhwaDetail /></ProtectedRoute>} />
        <Route path="/manhwa/anilist/:anilist_id" element={<ProtectedRoute><ManhwaDetail /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      </Route>
      
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App