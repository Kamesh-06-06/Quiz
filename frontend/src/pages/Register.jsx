import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import api from '../services/api';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    institution: '',
    department: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/students/register', formData);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: 'name', label: 'Full Name', type: 'text', placeholder: 'Enter your full name…', autoComplete: 'name' },
    { key: 'email', label: 'Email Address', type: 'email', placeholder: 'student@example.com…', autoComplete: 'email' },
    { key: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 000 0000…', autoComplete: 'tel' },
    { key: 'institution', label: 'Institution', type: 'text', placeholder: 'University or school…', autoComplete: 'organization' },
    { key: 'department', label: 'Department', type: 'text', placeholder: 'e.g. Computer Science…', autoComplete: 'off' },
  ];

  return (
    <div className="flex flex-grow items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111629] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-400">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-slate-50">Student Registration</h1>
          <p className="mt-1 text-sm text-slate-400">Create a student account to access quizzes.</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field) => (
            <div key={field.key}>
              <label htmlFor={`reg-${field.key}`} className="mb-1 block text-xs font-medium text-slate-300">
                {field.label}
              </label>
              <input
                id={`reg-${field.key}`}
                name={field.key}
                type={field.type}
                required
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                value={formData[field.key]}
                onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500"
              />
            </div>
          ))}

          <div>
            <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-slate-300">
              Password
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              required
              autoComplete="new-password"
              placeholder="Create a password…"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 h-11 w-full rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
          >
            {loading ? 'Creating Account…' : 'Register'}
          </button>

          <p className="pt-2 text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-violet-400 hover:text-violet-300">
              Login here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;
