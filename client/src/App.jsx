import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import api from './services/api';
import { Auth } from './components/layout/Auth';
import { Workspace } from './components/layout/Workspace';
import './App.css';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);
  if (checking)
    return (
      <div className="auth-screen">
        <div className="spinner" />
        <span>Loading CloudCost</span>
      </div>
    );
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      {user ? <Workspace user={user} onUser={setUser} /> : <Auth onAuthenticated={setUser} />}
    </BrowserRouter>
  );
}
