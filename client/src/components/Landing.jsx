import React, { useState } from 'react';
// ИСПРАВЛЕНО: InfoCircle вместо infoCircle (с большой буквы)
import { ShieldCheck, GraphUp, People, Star, LightningCharge, ChatQuote, Lock, InfoCircle } from 'react-bootstrap-icons';
import { Modal, Button } from 'react-bootstrap';
import Dither from './Dither';

const Landing = ({ onLoginClick }) => {

    // Состояние для модального окна регистрации
    const [showRegModal, setShowRegModal] = useState(false);

    const stats = [
        { label: 'Обработано отзывов', value: '2,400+', icon: <ChatQuote size={30} /> },
        { label: 'Средний рейтинг', value: '4.7', icon: <Star size={30} /> },
        { label: 'Удалено спама', value: '500', icon: <ShieldCheck size={30} /> },
        { label: 'Скорость ответа', value: '15 мин', icon: <LightningCharge size={30} /> },
    ];

    const features = [
        { title: 'Мониторинг 24/7', text: 'Автоматический сбор отзывов с 2GIS и Яндекс карт в реальном времени.', icon: <GraphUp size={40} className="text-primary" /> },
        { title: 'Борьба со спамом', text: 'Умный бот автоматически находит и отправляет жалобы на накрученные отзывы.', icon: <ShieldCheck size={40} className="text-success" /> },
        { title: 'Единое окно', text: 'Управление репутацией ОЭЗ «Алабуга» и «Алабуга Политех» из одного интерфейса.', icon: <People size={40} className="text-info" /> },
    ];

    return (
        <div>
            {/* 1. HERO SECTION */}
            <div className="position-relative overflow-hidden p-5 text-center text-white bg-dark"
                 style={{
                     minHeight: '85vh',
                     display: 'flex',
                     flexDirection: 'column',
                     justifyContent: 'center',
                     position: 'relative'
                 }}>

                {/* ФОН DITHER */}
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}>
                    <Dither
                        waveColor={[0.1, 0.3, 0.8]}
                        waveSpeed={0.05}
                        waveFrequency={2.5}
                        pixelSize={4}
                        enableMouseInteraction={true}
                        mouseRadius={0.4}
                    />
                </div>

                {/* Подложка */}
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.3)', zIndex: 2 }}></div>

                {/* КОНТЕНТ */}
                <div className="col-md-8 p-lg-5 mx-auto my-5 position-relative" style={{ zIndex: 3 }}>
                    <h1 className="display-3 fw-bold mb-3 text-shadow">Alabuga Reputation</h1>
                    <p className="lead fw-normal mb-4 text-light opacity-90 text-shadow">
                        Корпоративная система управления репутацией и автоматизации работы с отзывами.
                        <br />
                        Превращаем обратную связь в стратегическое преимущество.
                    </p>
                    <div className="d-flex gap-3 justify-content-center lead fw-normal">
                        <button className="btn btn-primary btn-lg px-4 fw-bold shadow" onClick={() => onLoginClick('login')}>
                            🔐 Авторизация
                        </button>
                        {/* КНОПКА РЕГИСТРАЦИИ */}
                        <button
                            className="btn btn-outline-light btn-lg px-4 shadow"
                            onClick={() => setShowRegModal(true)}
                        >
                            📝 Регистрация
                        </button>
                    </div>
                </div>
            </div>

            {/* 2. РЕЗУЛЬТАТЫ ЗА ГОД */}
            <div className="container px-4 py-5" id="stats">
                <h2 className="pb-2 border-bottom text-center mb-5">🚀 Результаты за 2025 год</h2>
                <div className="row g-4 py-3 row-cols-1 row-cols-lg-4 text-center">
                    {stats.map((stat, idx) => (
                        <div key={idx} className="col">
                            <div className="p-4 rounded-3 shadow-sm border bg-white h-100">
                                <div className="d-inline-flex align-items-center justify-content-center text-bg-primary bg-gradient fs-2 mb-3 rounded-circle" style={{width: 60, height: 60}}>
                                    {stat.icon}
                                </div>
                                <h3 className="fs-2 fw-bold text-dark">{stat.value}</h3>
                                <p className="text-muted">{stat.label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* 4. Обновления */}
            <div className="container px-4 py-5" id="features">
                <h2 className="pb-2 border-bottom text-center mb-5">⚡ Возможности системы</h2>
                <div className="row g-4 py-5 row-cols-1 row-cols-lg-3">
                    {features.map((feature, idx) => (
                        <div key={idx} className="col d-flex align-items-start">
                            <div className="icon-square bg-light text-dark flex-shrink-0 me-3 rounded p-3 shadow-sm">
                                {feature.icon}
                            </div>
                            <div>
                                <h2>{feature.title}</h2>
                                <p>{feature.text}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="container px-4 py-5" id="features">
                <h2 className="pb-2 border-bottom text-center mb-5">⚡ Возможности системы</h2>
                <div className="row g-4 py-5 row-cols-1 row-cols-lg-3">
                    {features.map((feature, idx) => (
                        <div key={idx} className="col d-flex align-items-start">
                            <div className="icon-square bg-light text-dark flex-shrink-0 me-3 rounded p-3 shadow-sm">
                                {feature.icon}
                            </div>
                            <div>
                                <h2>{feature.title}</h2>
                                <p>{feature.text}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>


            {/* FOOTER */}
            <footer className="container py-3 my-4 border-top">
                <p className="text-center text-muted">© 2026 Alabuga HR. Все права защищены.</p>
            </footer>

            {/* === МОДАЛЬНОЕ ОКНО РЕГИСТРАЦИИ === */}
            <Modal show={showRegModal} onHide={() => setShowRegModal(false)} centered>
                <Modal.Body className="text-center p-5">
                    <div className="mb-4 text-warning">
                        <Lock size={64} />
                    </div>
                    <h3 className="mb-3 fw-bold">Доступ ограничен</h3>
                    <p className="text-muted mb-4">
                        Это закрытая корпоративная система. Самостоятельная регистрация недоступна в целях безопасности.
                    </p>

                    <div className="alert alert-light border text-start d-inline-block w-100">
                        <div className="d-flex align-items-center mb-2">
                            <InfoCircle className="text-primary me-2" />
                            <small className="fw-bold">Как получить доступ?</small>
                        </div>
                        <small className="text-muted d-block ps-4">
                            1. Обратитесь к своему руководителю.<br/>
                            2. Или напишите заявку в IT-департамент: <a href="mailto:help@alabuga.ru">help@alabuga.ru</a>
                        </small>
                    </div>

                    <div className="mt-4">
                        <Button variant="primary" onClick={() => setShowRegModal(false)} className="px-4">
                            Всё понятно
                        </Button>
                    </div>
                </Modal.Body>
            </Modal>

        </div>
    );
};

export default Landing;