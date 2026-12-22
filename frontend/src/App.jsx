import { BrowserRouter as Router, Outlet, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import UserLayout from './layouts/UserLayout';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import Instructions from './pages/Instructions';
import Quiz from './pages/Quiz';
import Result from './pages/Result';
import Leaderboard from './pages/Leaderboard';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import UserDashboard from './pages/UserDashboard';
import ExamAttempt from './pages/ExamAttempt';
import ManageExams from './pages/admin/ManageExams';
import ManageUsers from './pages/admin/ManageUsers';
import RoomManagement from './pages/admin/RoomManagement';
import UploadQuestions from './pages/admin/UploadQuestions';
import ExamResults from './pages/admin/ExamResults';
import MarkCalculation from './pages/admin/MarkCalculation';
import QualificationManagement from './pages/admin/QualificationManagement';
import AntiCheatReports from './pages/admin/AntiCheatReports';
import AdminSettings from './pages/admin/AdminSettings';

function PublicShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#090B16] text-slate-100">
      <Navbar />
      <main className="mx-auto flex w-full max-w-6xl flex-grow flex-col p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        {/* Public & Legacy Student Routes */}
        <Route element={<PublicShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route
            path="/instructions"
            element={
              <ProtectedRoute roles={['student', 'exam_user']}>
                <Instructions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/quiz"
            element={
              <ProtectedRoute roles={['student', 'exam_user']}>
                <Quiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/result"
            element={
              <ProtectedRoute roles={['student', 'exam_user']}>
                <Result />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Candidate / Exam User Dashboard */}
        <Route
          element={
            <ProtectedRoute roles={['exam_user', 'student']}>
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/exam/:examId" element={<ExamAttempt />} />
        </Route>

        {/* Admin Console Routes (11 sidebar items) */}
        <Route
          element={
            <ProtectedRoute roleRequired="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/exams" element={<ManageExams />} />
          <Route path="/admin/questions" element={<UploadQuestions />} />
          <Route path="/admin/users" element={<ManageUsers />} />
          <Route path="/admin/rooms" element={<RoomManagement />} />
          <Route path="/admin/results" element={<ExamResults />} />
          <Route path="/admin/marks" element={<MarkCalculation />} />
          <Route path="/admin/qualifications" element={<QualificationManagement />} />
          <Route path="/admin/anti-cheat" element={<AntiCheatReports />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
