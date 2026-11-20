import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../utils/api.ts';

const AuthPage: React.FC = () => {
  const { login, authNotice } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [message, setMessage] = useState(authNotice || '');

  useEffect(() => {
    if (authNotice) setMessage(authNotice);
  }, [authNotice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');

    if (isLogin) {
      // --- LOGIN LOGIC ---
      try {
        const res = await apiFetch('/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json() as { access_token?: string; token_type?: string; user?: { id: number; name: string; email: string; profile_picture?: string | null; created_at?: string; is_admin?: boolean }; detail?: string };
        if (res.ok) {
          if (!data.access_token || !data.user) {
            throw new Error('The server returned an invalid login response.');
          }
          setMessage("Login successful!");
          login({
            ...data,
            access_token: data.access_token,
            token_type: data.token_type || 'bearer',
            user: { ...data.user, is_admin: data.user.is_admin === true },
          });
        } else {
          setMessage(data.detail || "Login failed");
        }
      } catch (err) {
        console.error(err);
        setMessage("Network error, backend is down.");
      }
    } else {
      // --- SIGNUP LOGIC (With Photo) ---
      try {
        const formData = new FormData();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('password', password);
        if (profilePic) {
          formData.append('profile_picture', profilePic);
        }

        const res = await apiFetch('/register', {
          method: 'POST',
          body: formData, 
        });
        
        const data = await res.json();
        
        // YAHAN FIX KIYA GAYA HAI
        if (res.ok) {
          setMessage("Account created successfully! Please Sign In.");
          setIsLogin(true); // Signup ke baad direct Login screen par bhejein
          setPassword(''); // Password field khali kar dein
        } else {
          setMessage(data.detail || "Signup failed");
        }
      } catch (err) {
        console.error(err);
        setMessage("Network error, backend is down.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-gray-800 rounded-xl shadow-2xl p-8 border border-emerald-900/50">
        <h2 className="text-3xl font-bold text-center text-emerald-400 mb-8">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>
        
        {message && (
          <div className="mb-4 p-3 rounded bg-gray-700/50 text-emerald-400 text-center text-sm border border-emerald-800">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <>
              <div>
                <label className="block text-gray-400 text-sm mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition"
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="block text-gray-400 text-sm mb-1">Profile Photo (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProfilePic(e.target.files ? e.target.files[0] : null)}
                  className="block w-full text-sm text-gray-400
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-md file:border-0
                    file:text-sm file:font-semibold
                    file:bg-emerald-600 file:text-white
                    hover:file:bg-emerald-700 cursor-pointer transition"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-gray-400 text-sm mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition"
              placeholder="name@example.com"
            />
          </div>

          <div>
            <label className="block text-gray-400 text-sm mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-lg transition duration-200"
          >
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-400 text-sm">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-emerald-400 hover:text-emerald-300 font-semibold"
          >
            {isLogin ? 'Sign up here' : 'Login here'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthPage;