import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import Dashboard from './pages/Dashboard';
import Notifications from './pages/Notifications';
import ProblemNew from './pages/problems/ProblemNew';
import ProblemList from './pages/problems/ProblemList';
import ProblemDetail from './pages/problems/ProblemDetail';
import ProposalForm from './pages/proposals/ProposalForm';
import ProposalList from './pages/proposals/ProposalList';
import ProjectList from './pages/projects/ProjectList';
import ProjectDetail from './pages/projects/ProjectDetail';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/problems" element={<ProblemList />} />
        <Route path="/problems/new" element={<ProtectedRoute roles={['citizen', 'government', 'admin']}><ProblemNew /></ProtectedRoute>} />
        <Route path="/problems/:id" element={<ProblemDetail />} />
        <Route path="/proposals" element={<ProtectedRoute roles={['university', 'admin', 'government']}><ProposalList /></ProtectedRoute>} />
        <Route path="/proposals/new" element={<ProtectedRoute roles={['university']}><ProposalForm /></ProtectedRoute>} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
