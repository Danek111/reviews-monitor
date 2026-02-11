import { useState } from 'react';
import axios from 'axios';

const Footer = ({ token, role }) => {
    const [loading, setLoading] = useState(false);

    const handleAddAccount = async () => {
        if (!confirm('Сейчас откроется окно браузера на сервере. Введите там логин/пароль от 2GIS вручную. После успешного входа браузер закроется сам.')) return;

        setLoading(true);
        try {
            // Запрос на сервер для запуска браузера
            const res = await axios.post('http://localhost:3000/api/admin/login-2gis', {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert('✅ ' + res.data.message);
        } catch (err) {
            alert('❌ Ошибка: ' + (err.response?.data?.message || err.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <footer className="footer mt-auto py-3 bg-white border-top shadow-sm" style={{ position: 'fixed', bottom: 0, width: '100%', left: 0, zIndex: 1000 }}>
            <div className="container d-flex justify-content-between align-items-center">
                <span className="text-muted">© 2026 Мониторинг Отзывов</span>

                <div className="d-flex gap-2">
                    {/* Кнопка видна только Админу */}
                    {role === 'admin' && (
                        <button
                            onClick={handleAddAccount}
                            className="btn btn-sm btn-outline-primary d-flex align-items-center"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                    Вход...
                                </>
                            ) : (
                                <>
                                    ➕ Добавить аккаунт 2GIS
                                </>
                            )}
                        </button>
                    )}

                    <a href="https://account.2gis.com/" target="_blank" rel="noreferrer" className="btn btn-sm btn-link text-decoration-none">
                        Перейти в 2GIS
                    </a>
                </div>
            </div>
        </footer>
    );
};

export default Footer;