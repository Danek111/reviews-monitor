import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { jwtDecode } from "jwt-decode";

import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Feed from './components/Feed';
import Home from './components/Home';
import Settings from './components/Settings';
import Landing from './components/Landing';

function AppContent() {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [role, setRole] = useState(null);
    const [showLogin, setShowLogin] = useState(false);

    // === ТЕМА (DARK / LIGHT) ===
    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    };

    const navigate = useNavigate();

    // Функция называется logout
    const logout = () => {
        setToken(null);
        setRole(null);
        setShowLogin(false);
        localStorage.removeItem('token');
        navigate('/');
    };

    useEffect(() => {
        if (token) {
            try {
                const decoded = jwtDecode(token);
                setRole(decoded.role);
                localStorage.setItem('token', token);
            } catch (e) {
                logout();
            }
        }
    }, [token]);

    // === ГЛОБАЛЬНЫЕ СТИЛИ И ПЕРЕМЕННЫЕ ===
    const globalStyles = `
        :root {
            /* ЦВЕТОВЫЕ ПЕРЕМЕННЫЕ */
            --primary: #3b82f6;
            --bg-body: ${theme === 'light' ? '#f3f4f6' : '#0f172a'};
            --bg-card: ${theme === 'light' ? '#ffffff' : '#1e293b'};
            --text-main: ${theme === 'light' ? '#1f2937' : '#f8fafc'};
            --text-muted: ${theme === 'light' ? '#6b7280' : '#94a3b8'};
            --border-color: ${theme === 'light' ? '#e5e7eb' : '#334155'};
            --shadow: ${theme === 'light' ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : '0 4px 6px -1px rgba(0, 0, 0, 0.5)'};
            --header-bg: ${theme === 'light' ? 'linear-gradient(90deg, #104e8b 0%, #007bff 100%)' : '#1e293b'};
        }

        body {
            background-color: var(--bg-body);
            color: var(--text-main);
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            transition: background-color 0.3s ease, color 0.3s ease;
            margin: 0;
        }

        /* ХЕДЕР */
        .app-header {
            background: var(--header-bg);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            color: white;
            position: sticky;
            top: 0;
            z-index: 1000;
            border-bottom: ${theme === 'dark' ? '1px solid #334155' : 'none'};
        }

        .header-container {
            max-width: 1200px;
            margin: 0 auto;
            display: flex;
            align-items: center;
            justify-content: space-between;
            height: 70px;
            padding: 0 24px;
        }

        .nav-link-custom {
            color: rgba(255, 255, 255, 0.7);
            text-decoration: none;
            font-weight: 500;
            padding: 0 15px;
            height: 100%;
            display: flex;
            align-items: center;
            transition: all 0.2s;
            position: relative;
        }
        .nav-link-custom:hover, .nav-link-custom.active {
            color: white;
        }
        .nav-link-custom.active::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            height: 4px;
            background: white;
            border-radius: 4px 4px 0 0;
        }

        /* Кнопка смены темы */
        .theme-toggle {
            background: rgba(255, 255, 255, 0.2);
            border: none;
            color: white;
            width: 36px;
            height: 36px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: transform 0.2s;
            margin-left: 20px;
        }
        .theme-toggle:hover {
            transform: rotate(15deg) scale(1.1);
            background: rgba(255, 255, 255, 0.3);
        }
    `;

    if (!token) {
        if (!showLogin) return <Landing onLoginClick={() => setShowLogin(true)} />;
        return (
            <div>
                <button
                    onClick={() => setShowLogin(false)}
                    className="btn btn-link text-decoration-none position-absolute top-0 start-0 m-4"
                    style={{ zIndex: 100, background: 'white', borderRadius: '30px', padding: '10px 20px' }}
                >
                    ← Назад
                </button>
                <Login onLogin={setToken} />
            </div>
        );
    }

    // === ИСПРАВЛЕНИЕ ЗДЕСЬ ===
    // Мы связываем prop 'onLogout' с функцией 'logout'
    const commonProps = {
        token,
        role,
        onLogout: logout, // <--- БЫЛО ПРОСТО onLogout, СТАЛО onLogout: logout
        theme
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <style>{globalStyles}</style>

            <header className="app-header">
                <div className="header-container">
                    <div className="d-flex align-items-center">
                        <NavLink to="/" className="text-white text-decoration-none fw-bold fs-4 me-5">
                            📊 Алабуга Мониторинг
                        </NavLink>

                        <nav className="d-flex h-100">
                            <NavLink to="/" className={({ isActive }) => `nav-link-custom ${isActive ? 'active' : ''}`} end>Главная</NavLink>
                            <NavLink to="/dashboard" className={({ isActive }) => `nav-link-custom ${isActive ? 'active' : ''}`}>Аналитика</NavLink>
                            <NavLink to="/feed" className={({ isActive }) => `nav-link-custom ${isActive ? 'active' : ''}`}>Лента</NavLink>
                            <NavLink to="/settings" className={({ isActive }) => `nav-link-custom ${isActive ? 'active' : ''}`}>Настройки</NavLink>
                        </nav>
                    </div>

                    <div className="d-flex align-items-center">
                        <span className="text-white opacity-75 small me-3">Роль: {role}</span>
                        <button onClick={toggleTheme} className="theme-toggle" title="Сменить тему">
                            {theme === 'light' ? '🌙' : '☀️'}
                        </button>
                    </div>
                </div>
            </header>

            <main style={{ flex: 1, padding: '30px 20px' }}>
                <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                    <Routes>
                        <Route path="/" element={<Home {...commonProps} />} />
                        <Route path="/dashboard" element={<Dashboard {...commonProps} />} />
                        <Route path="/feed" element={<Feed {...commonProps} />} />
                        <Route path="/settings" element={<Settings {...commonProps} />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </div>
            </main>
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AppContent />
        </BrowserRouter>
    );
}