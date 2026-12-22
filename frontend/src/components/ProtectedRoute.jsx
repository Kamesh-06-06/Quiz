import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, roleRequired, roles }) => {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  const allowedRoles = roles || (roleRequired ? [roleRequired] : null);
  const isAdminRoute = allowedRoles && allowedRoles.length === 1 && allowedRoles[0] === 'admin';

  if (!token) {
    return <Navigate to={isAdminRoute ? '/admin' : '/login'} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  return children;
};

export default ProtectedRoute;
