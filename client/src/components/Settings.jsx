import { useState, useEffect } from 'react';
import axios from 'axios';

const Settings = ({ token, role, theme }) => {
    const [activeTab, setActiveTab] = useState('users');
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);

    // НОВОЕ: Информация об интеграции
    const [integrationInfo, setIntegrationInfo] = useState({
        connected: false,
        email: '',
        date: ''
    });

    const [newUser, setNewUser] = useState({ username: '', password: '', role: 'user' });
    const [parseUrl, setParseUrl] = useState('');
    const [parseResult, setParseResult] = useState(null);

    const api = axios.create({
        baseURL: 'http://localhost:3000/api',
        headers: { Authorization: `Bearer ${token}` }
    });

    const roleTranslations = {
        admin: 'Администратор',
        manager: 'Менеджер',
        user: 'Сотрудник'
    };

    // Загрузка данных в зависимости от вкладки
    useEffect(() => {
        if (role === 'admin' && activeTab === 'users') fetchUsers();
        if (activeTab === 'integrations') fetchIntegrationStatus();
    }, [activeTab, role]);

    const fetchUsers = async () => {
        try { const res = await api.get('/users'); setUsers(res.data); } catch (e) {}
    };

    // НОВОЕ: Получение статуса из папки профиля на бэкенде
    const fetchIntegrationStatus = async () => {
        try {
            const res = await api.get('/admin/integration-status');
            setIntegrationInfo(res.data);
        } catch (e) {
            console.error("Не удалось получить статус интеграции");
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            await api.post('/users', newUser);
            setNewUser({ username: '', password: '', role: 'user' });
            fetchUsers();
        } catch (e) { alert('Ошибка: Логин занят'); }
    };

    const handleDeleteUser = async (id) => {
        if (window.confirm('Удалить сотрудника?')) {
            await api.delete(`/users/${id}`);
            fetchUsers();
        }
    };

    const handleIntegrate2Gis = async () => {
        if (!window.confirm('Открыть окно браузера для авторизации в 2ГИС?')) return;
        setLoading(true);
        try {
            // Этот запрос открывает ВИДИМОЕ окно Puppeteer на сервере
            await api.post('/admin/login-2gis');
            alert('Окно открыто на сервере. После входа просто закройте его, сессия сохранится.');
            // Обновляем статус после закрытия окна (можно добавить задержку или кнопку "Обновить")
            setTimeout(fetchIntegrationStatus, 5000);
        }
        catch (e) { alert('Ошибка запуска браузера'); }
        finally { setLoading(false); }
    };

    const handleTestParse = async () => {
        setLoading(true); setParseResult(null);
        try { const res = await api.post('/parser/test', { url: parseUrl }); setParseResult(res.data); }
        catch (e) { alert('Ошибка парсинга'); }
        finally { setLoading(false); }
    };

    const cssStyles = `
        .settings-card {
            background: var(--bg-card, #ffffff);
            border-radius: 20px;
            border: 1px solid var(--border-color, #f1f3f5);
            box-shadow: 0 10px 30px rgba(0,0,0,0.04);
            transition: transform 0.2s ease;
            overflow: hidden;
            color: var(--text-main, #343a40);
        }
        .integration-badge {
            font-size: 0.75rem;
            padding: 4px 12px;
            border-radius: 30px;
            font-weight: 700;
        }
        .status-online { background: #ebfbee; color: #2f9e44; }
        .status-offline { background: #fff5f5; color: #e03131; }
        
        .info-block {
            background: rgba(0,0,0,0.03);
            border-radius: 12px;
            padding: 15px;
            margin-top: 20px;
            text-align: left;
            font-size: 0.9rem;
        }

        .custom-tabs { background: #f1f3f5; padding: 6px; border-radius: 16px; display: inline-flex; gap: 10px; }
        .custom-tab-btn { border: none; background: transparent; padding: 10px 24px; border-radius: 12px; font-weight: 600; color: #6c757d; transition: all 0.3s; }
        .custom-tab-btn.active { background: #fff; color: #104e8b; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
        .modern-input { border: 2px solid #f1f3f5; border-radius: 12px; padding: 12px 16px; transition: all 0.2s; background: #f8f9fa; }
        .btn-primary-modern { background: linear-gradient(135deg, #104e8b 0%, #007bff 100%); color: white; border-radius: 12px; padding: 12px; font-weight: 600; border: none; }
        .modern-table td { padding: 15px 5px; border-bottom: 1px solid #f1f3f5; }
        .role-badge { padding: 6px 12px; border-radius: 30px; font-size: 0.75rem; font-weight: 700; }
        .badge-admin { background: #ffe3e3; color: #e03131; }
        .badge-manager { background: #e7f5ff; color: #1971c2; }
        .badge-user { background: #ebfbee; color: #2f9e44; }
    `;

    return (
        <div className="container py-5">
            <style>{cssStyles}</style>

            <div className="d-flex align-items-center justify-content-between mb-5">
                <div>
                    <h2 className="fw-bold mb-1">Настройки</h2>
                    <p className="text-muted mb-0">Управление системой и внешними доступами</p>
                </div>

                <div className="custom-tabs">
                    {role === 'admin' && (
                        <button className={`custom-tab-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>👥 Сотрудники</button>
                    )}
                    <button className={`custom-tab-btn ${activeTab === 'integrations' ? 'active' : ''}`} onClick={() => setActiveTab('integrations')}>🔌 Интеграции</button>
                    <button className={`custom-tab-btn ${activeTab === 'parser' ? 'active' : ''}`} onClick={() => setActiveTab('parser')}>🕷️ Парсер</button>
                </div>
            </div>

            {/* ВКЛАДКА: ПОЛЬЗОВАТЕЛИ */}
            {activeTab === 'users' && role === 'admin' && (
                <div className="row g-4">
                    <div className="col-lg-4">
                        <div className="settings-card p-4 h-100">
                            <h5 className="fw-bold mb-4">Добавить доступ</h5>
                            <form onSubmit={handleCreateUser}>
                                <div className="mb-3">
                                    <label className="text-muted small fw-bold mb-2">ЛОГИН</label>
                                    <input className="form-control modern-input" value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} required />
                                </div>
                                <div className="mb-3">
                                    <label className="text-muted small fw-bold mb-2">ПАРОЛЬ</label>
                                    <input className="form-control modern-input" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} required type="password" />
                                </div>
                                <div className="mb-4">
                                    <label className="text-muted small fw-bold mb-2">РОЛЬ</label>
                                    <select className="form-select modern-input" value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value })}>
                                        <option value="user">Сотрудник</option>
                                        <option value="manager">Менеджер</option>
                                        <option value="admin">Администратор</option>
                                    </select>
                                </div>
                                <button className="btn btn-primary-modern w-100 mt-2">+ Создать пользователя</button>
                            </form>
                        </div>
                    </div>

                    <div className="col-lg-8">
                        <div className="settings-card p-4 h-100">
                            <h5 className="fw-bold mb-4">Активные пользователи</h5>
                            <div className="table-responsive">
                                <table className="table modern-table">
                                    <thead><tr><th>Пользователь</th><th>Уровень доступа</th><th className="text-end">Действие</th></tr></thead>
                                    <tbody>
                                    {users.map(u => (
                                        <tr key={u.id}>
                                            <td>
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="rounded-circle bg-light d-flex align-items-center justify-content-center fw-bold text-primary" style={{width: '40px', height: '40px'}}>{u.username.charAt(0).toUpperCase()}</div>
                                                    <span>{u.username}</span>
                                                </div>
                                            </td>
                                            <td><span className={`role-badge badge-${u.role}`}>{roleTranslations[u.role] || u.role}</span></td>
                                            <td className="text-end">
                                                {u.username !== 'admin' && <button onClick={() => handleDeleteUser(u.id)} className="btn btn-link text-danger p-0 text-decoration-none opacity-50 hover-opacity-100">Удалить</button>}
                                            </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ВКЛАДКА: ИНТЕГРАЦИИ (ОБНОВЛЕННАЯ) */}
            {activeTab === 'integrations' && (
                <div className="row justify-content-center">
                    <div className="col-lg-8">
                        <div className="settings-card p-5 text-center">
                            <div className="mb-4 d-inline-block p-4 rounded-circle bg-success bg-opacity-10">
                                <span style={{fontSize: '3rem'}}>🗺️</span>
                            </div>
                            <h3 className="fw-bold mb-1">Интеграция с 2GIS</h3>

                            <div className="mb-4">
                                <span className={`integration-badge ${integrationInfo.connected ? 'status-online' : 'status-offline'}`}>
                                    {integrationInfo.connected ? '● ПОДКЛЮЧЕНО' : '○ НЕ АВТОРИЗОВАНО'}
                                </span>
                            </div>

                            <p className="text-muted mb-5" style={{maxWidth: '500px', margin: '0 auto'}}>
                                Авторизация позволяет системе автоматически отправлять жалобы и отвечать на отзывы через ваш официальный аккаунт 2ГИС.
                            </p>

                            <div className="d-grid gap-3 d-sm-flex justify-content-center">
                                <button onClick={handleIntegrate2Gis} disabled={loading} className="btn btn-primary-modern px-5 py-3 d-flex align-items-center gap-2 justify-content-center">
                                    {loading ? 'Запуск браузера...' : integrationInfo.connected ? '🔄 Сменить аккаунт' : '🔑 Войти в аккаунт'}
                                </button>
                            </div>

                            {integrationInfo.connected && (
                                <div className="info-block border">
                                    <div className="mb-1"><strong>Активная почта:</strong> {integrationInfo.email || '—'}</div>
                                    <div><strong>Последнее обновление сессии:</strong> {integrationInfo.date ? new Date(integrationInfo.date).toLocaleString() : '—'}</div>
                                </div>
                            )}

                            {!integrationInfo.connected && (
                                <div className="mt-4 text-muted small">
                                    <span className="badge bg-light text-dark border me-2">Важно:</span>
                                    При первом входе может потребоваться ввод капчи в открывшемся окне.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ВКЛАДКА: ПАРСЕР */}
            {activeTab === 'parser' && (
                <div className="row justify-content-center">
                    <div className="col-lg-8">
                        <div className="settings-card p-4">
                            <h5 className="fw-bold mb-4">🕷️ Тест парсера</h5>
                            <div className="input-group mb-3">
                                <input type="text" className="form-control modern-input" style={{borderTopRightRadius: 0, borderBottomRightRadius: 0}} placeholder="https://2gis.ru/..." value={parseUrl} onChange={e => setParseUrl(e.target.value)} />
                                <button className="btn btn-dark px-4" onClick={handleTestParse} disabled={loading}>{loading ? 'Загрузка...' : 'Сканировать'}</button>
                            </div>
                            {parseResult && (
                                <div className="mt-4 p-3 bg-light rounded-3 border" style={{fontFamily: 'monospace', fontSize: '13px'}}>
                                    <h6 className="text-success fw-bold mb-2">✅ Результат (JSON):</h6>
                                    <pre className="mb-0 text-dark">{JSON.stringify(parseResult, null, 2)}</pre>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;