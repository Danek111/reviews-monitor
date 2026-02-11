import React from 'react';
import { GraphUpArrow, ChatQuote, PersonPlus, ShieldCheck, ClockHistory } from 'react-bootstrap-icons';
import { useNavigate } from "react-router-dom";

const Home = ({ userRole, onNavigate, onLogout }) => {
const navigate = useNavigate();
    const cardStyle = {
        cursor: 'pointer',
        transition: 'transform 0.2s, box-shadow 0.2s',
        border: 'none'
    };

    const handleMouseEnter = (e) => {
        e.currentTarget.style.transform = 'translateY(-5px)';
        e.currentTarget.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)';
    };

    const handleMouseLeave = (e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 0.125rem 0.25rem rgba(0,0,0,0.075)';
    };

    return (
        <div className="container mt-5">
            <div className="p-5 mb-5 rounded-4 shadow text-white"
                 style={{ background: 'linear-gradient(135deg, #0d6efd 0%, #6610f2 100%)' }}>
                <div className="d-flex justify-content-between align-items-center">
                    <div>
                        <h1 className="display-4 fw-bold">Добро пожаловать, {userRole}!</h1>
                        <p className="lead">Система мониторинга репутации «Алабуга» готова к работе.</p>
                        <hr className="my-4" style={{ borderColor: 'rgba(255,255,255,0.3)' }} />
                        <p>Сегодня отличный день, чтобы проверить отзывы и повысить рейтинг.</p>
                        <button
                            className="btn btn-light btn-lg fw-bold px-4"
                            onClick={() => navigate('dashboard')}
                        >
                            🚀 Перейти к аналитике
                        </button>
                    </div>
                    <div className="d-none d-lg-block opacity-50">
                        <ShieldCheck size={180} />
                    </div>
                </div>
            </div>
            <h4 className="mb-4 text-muted fw-bold text-uppercase small ls-1">Быстрый доступ</h4>

            <div className="row g-4">

                <div className="col-md-4">
                    <div className="card h-100 shadow-sm p-3"
                         style={cardStyle}
                         onMouseEnter={handleMouseEnter}
                         onMouseLeave={handleMouseLeave}
                         onClick={() => navigate('dashboard')}
                    >
                        <div className="card-body text-center">
                            <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-inline-flex p-3 mb-3">
                                <GraphUpArrow size={32} />
                            </div>
                            <h5 className="card-title fw-bold">Аналитика</h5>
                            <p className="card-text text-muted small">
                                Динамика рейтингов, тональность отзывов и отчеты по компаниям.
                            </p>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card h-100 shadow-sm p-3"
                         style={cardStyle}
                         onMouseEnter={handleMouseEnter}
                         onMouseLeave={handleMouseLeave}
                         onClick={() => onNavigate('feed')}
                    >
                        <div className="card-body text-center">
                            <div className="bg-success bg-opacity-10 text-success rounded-circle d-inline-flex p-3 mb-3">
                                <ChatQuote size={32} />
                            </div>
                            <h5 className="card-title fw-bold">Лента отзывов</h5>
                            <p className="card-text text-muted small">
                                Читайте свежие отзывы из 2GIS и отправляйте жалобы в один клик.
                            </p>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card h-100 shadow-sm p-3"
                         style={cardStyle}
                         onMouseEnter={handleMouseEnter}
                         onMouseLeave={handleMouseLeave}
                         onClick={() => userRole === 'admin' ? alert('Управление аккаунтами доступно в футере ленты') : alert('Доступно только админу')}
                    >
                        <div className="card-body text-center">
                            <div className={`rounded-circle d-inline-flex p-3 mb-3 ${userRole === 'admin' ? 'bg-warning bg-opacity-10 text-warning' : 'bg-secondary bg-opacity-10 text-secondary'}`}>
                                <PersonPlus size={32} />
                            </div>
                            <h5 className="card-title fw-bold">Аккаунты</h5>
                            <p className="card-text text-muted small">
                                Подключение новых учетных записей 2GIS и управление доступами.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-5 pt-4 text-center text-muted border-top">
                <small className="d-flex align-items-center justify-content-center gap-2">
                    <ClockHistory /> Последнее обновление системы: Сегодня в 09:00
                </small>
                <br />
                <button onClick={onLogout} className="btn btn-link text-danger text-decoration-none btn-sm mt-2">
                    Выйти из системы
                </button>
            </div>
        </div>
    );
};

export default Home;