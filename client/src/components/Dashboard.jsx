import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import DatePicker, { registerLocale } from 'react-datepicker';
import { ru } from 'date-fns/locale'; // Импорт русской локали
import "react-datepicker/dist/react-datepicker.css"; // Базовые стили

import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';

// Регистрируем плагины и локаль
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler);
registerLocale('ru', ru);

const Dashboard = ({ token, role, onLogout, theme }) => {
    const [allData, setAllData] = useState(null);
    const [loading, setLoading] = useState(true);

    // === ФИЛЬТРЫ ===
    const [selectedCompany, setSelectedCompany] = useState('All');
    // Используем массив для диапазона [начало, конец]
    const [dateRange, setDateRange] = useState([null, null]);
    const [startDate, endDate] = dateRange;

    const navigate = useNavigate();
    const api = axios.create({ baseURL: 'http://localhost:3000/api', headers: { Authorization: `Bearer ${token}` } });

    useEffect(() => {
        api.get('/analytics').then(res => setAllData(res.data)).finally(() => setLoading(false));
    }, []);

    // === ЛОГИКА АНАЛИТИКИ ===
    const analytics = useMemo(() => {
        if (!allData || !allData.rawReviews) return null;

        const filteredRaw = allData.rawReviews.filter(r => {
            const rDate = new Date(r.created_at_source);
            const matchCompany = selectedCompany === 'All' || r.company_name === selectedCompany;

            // Фильтр по дате (Range Picker)
            let matchDate = true;
            if (startDate) {
                const start = new Date(startDate); start.setHours(0,0,0,0);
                if (rDate < start) matchDate = false;
            }
            if (endDate) {
                const end = new Date(endDate); end.setHours(23,59,59,999);
                if (rDate > end) matchDate = false;
            }

            return matchCompany && matchDate;
        });

        // Разделение на Активные и Архивные
        const archivedReviews = filteredRaw.filter(r => r.is_archived === true || r.status === 'archived');
        const activeReviews = filteredRaw.filter(r => !r.is_archived && r.status !== 'archived');

        const totalActive = activeReviews.length;
        const totalArchived = archivedReviews.length;

        // Метрики
        const totalRating = activeReviews.reduce((sum, r) => sum + r.rating, 0);
        const avgRating = totalActive > 0 ? (totalRating / totalActive).toFixed(1) : "0.0";

        // NPS
        const promoters = activeReviews.filter(r => r.rating === 5).length;
        const detractors = activeReviews.filter(r => r.rating <= 3).length;
        const nps = totalActive > 0 ? Math.round(((promoters - detractors) / totalActive) * 100) : 0;

        // Негатив (24ч)
        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);
        const negative24h = activeReviews.filter(r => r.rating <= 3 && new Date(r.created_at_source) > oneDayAgo).length;

        // Звезды
        const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        activeReviews.forEach(r => {
            const star = Math.round(r.rating);
            if (starCounts[star] !== undefined) starCounts[star]++;
        });

        // Динамика
        const sentimentMap = {};
        const sortedReviews = [...activeReviews].sort((a, b) => new Date(a.created_at_source) - new Date(b.created_at_source));

        sortedReviews.forEach(r => {
            const dateObj = new Date(r.created_at_source);
            const dateKey = dateObj.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });

            if (!sentimentMap[dateKey]) sentimentMap[dateKey] = { positive: 0, negative: 0 };

            if (r.rating >= 4) sentimentMap[dateKey].positive++;
            else sentimentMap[dateKey].negative++;
        });

        // Источники
        const sources = {};
        activeReviews.forEach(r => { sources[r.source] = (sources[r.source] || 0) + 1; });

        return {
            widgets: { avgRating, negative24h, totalActive, totalArchived, nps },
            sentimentDynamics: sentimentMap,
            sourceStats: sources,
            starCounts
        };
    }, [allData, selectedCompany, dateRange]);

    // === КРАСИВЫЕ СТИЛИ (Включая переопределение календаря) ===
    const chartTextColor = theme === 'dark' ? '#94a3b8' : '#64748b';
    const chartGridColor = theme === 'dark' ? '#334155' : '#e2e8f0';

    const dashboardStyles = `
        /* KPI Cards */
        .stat-card {
            background: var(--bg-card);
            border-radius: 16px;
            padding: 24px;
            border: 1px solid var(--border-color);
            box-shadow: var(--shadow);
            position: relative;
            overflow: hidden;
            transition: transform 0.2s;
            height: 100%;
        }
        .stat-card:hover { transform: translateY(-3px); }
        .stat-value {
            font-size: 2.5rem;
            font-weight: 800;
            margin-bottom: 5px;
            color: var(--text-main);
        }
        .stat-label {
            color: var(--text-muted);
            font-weight: 600;
            text-transform: uppercase;
            font-size: 0.75rem;
            letter-spacing: 1px;
        }
        .stat-icon-bg {
            position: absolute;
            right: -10px;
            bottom: -10px;
            font-size: 5rem;
            opacity: 0.05;
            transform: rotate(-15deg);
            color: var(--text-main);
        }

        /* --- КРАСИВЫЙ КАЛЕНДАРЬ (React Datepicker Overrides) --- */
        .react-datepicker-wrapper {
            width: auto;
        }
        .custom-date-input {
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            color: var(--text-main);
            padding: 10px 15px;
            border-radius: 50px;
            font-size: 0.9rem;
            font-weight: 500;
            outline: none;
            width: 240px;
            text-align: center;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 2px 5px rgba(0,0,0,0.05);
        }
        .custom-date-input:hover, .custom-date-input:focus {
            border-color: #3b82f6;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
        }

        /* Само выпадающее окно */
        .react-datepicker {
            font-family: 'Inter', sans-serif;
            background-color: var(--bg-card);
            border: 1px solid var(--border-color);
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            border-radius: 16px;
            overflow: hidden;
        }
        .react-datepicker__header {
            background-color: var(--bg-card);
            border-bottom: 1px solid var(--border-color);
            padding-top: 15px;
        }
        .react-datepicker__current-month {
            color: var(--text-main);
            font-weight: 700;
            margin-bottom: 10px;
        }
        .react-datepicker__day-name {
            color: var(--text-muted);
        }
        .react-datepicker__day {
            color: var(--text-main);
            border-radius: 50%;
            transition: background 0.2s;
        }
        .react-datepicker__day:hover {
            background-color: #3b82f6;
            color: white;
        }
        .react-datepicker__day--selected, 
        .react-datepicker__day--in-range {
            background-color: #3b82f6;
            color: white;
        }
        .react-datepicker__day--in-selecting-range {
            background-color: rgba(59, 130, 246, 0.3);
            color: var(--text-main);
        }
        .react-datepicker__day--disabled {
            color: var(--text-muted);
            opacity: 0.3;
        }
        
        /* Графики */
        .chart-box {
            background: var(--bg-card);
            border-radius: 20px;
            padding: 25px;
            border: 1px solid var(--border-color);
            box-shadow: var(--shadow);
            height: 100%;
        }
        .chart-title {
            color: var(--text-main);
            font-weight: 700;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .filter-btn {
            background: var(--bg-card);
            color: var(--text-muted);
            border: 1px solid var(--border-color);
            padding: 8px 16px;
            border-radius: 20px;
            transition: all 0.2s;
        }
        .filter-btn:hover { border-color: #3b82f6; color: #3b82f6; }
        .filter-btn.active { background: #3b82f6; color: white; border-color: #3b82f6; }
    `;

    if (loading || !analytics) return (
        <div className="d-flex justify-content-center align-items-center" style={{height: '60vh'}}>
            <div className="spinner-border text-primary" role="status"></div>
        </div>
    );

    const dates = Object.keys(analytics.sentimentDynamics);

    const lineChartData = {
        labels: dates,
        datasets: [
            {
                label: 'Позитив',
                data: dates.map(d => analytics.sentimentDynamics[d].positive),
                borderColor: '#2ecc71',
                backgroundColor: 'rgba(46, 204, 113, 0.1)',
                fill: true, tension: 0.4, pointRadius: 3,
            },
            {
                label: 'Негатив',
                data: dates.map(d => analytics.sentimentDynamics[d].negative),
                borderColor: '#e74c3c',
                backgroundColor: 'rgba(231, 76, 60, 0.1)',
                fill: true, tension: 0.4, pointRadius: 3,
            }
        ],
    };

    const commonChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { labels: { color: chartTextColor } },
            title: { display: false }
        },
        scales: {
            x: {
                ticks: { color: chartTextColor },
                grid: { display: false }
            },
            y: {
                ticks: { color: chartTextColor },
                grid: { color: chartGridColor, borderDash: [5, 5] }
            }
        }
    };

    const starsData = {
        labels: ['5 ★', '4 ★', '3 ★', '2 ★', '1 ★'],
        datasets: [{
            data: [
                analytics.starCounts[5], analytics.starCounts[4], analytics.starCounts[3],
                analytics.starCounts[2], analytics.starCounts[1]
            ],
            backgroundColor: ['#2ecc71', '#3498db', '#f1c40f', '#e67e22', '#e74c3c'],
            borderRadius: 6,
            barThickness: 20
        }]
    };

    const doughnutData = {
        labels: Object.keys(analytics.sourceStats),
        datasets: [{
            data: Object.values(analytics.sourceStats),
            backgroundColor: ['#3b82f6', '#10b981', '#8b5cf6'],
            borderWidth: 0,
        }]
    };

    return (
        <div className="container py-4">
            <style>{dashboardStyles}</style>

            {/* ХЕДЕР И ФИЛЬТРЫ */}
            <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-end mb-5 gap-3">
                <div>
                    <h2 className="fw-bold mb-1" style={{color: 'var(--text-main)'}}>Аналитическая панель</h2>
                    <p className="m-0" style={{color: 'var(--text-muted)'}}>Обзор репутации и удаленных отзывов</p>
                </div>

                <div className="d-flex flex-column flex-md-row gap-3 align-items-center">

                    {/* КРАСИВЫЙ КАЛЕНДАРЬ */}
                    <div style={{position: 'relative'}}>
                        <DatePicker
                            selectsRange={true}
                            startDate={startDate}
                            endDate={endDate}
                            onChange={(update) => {
                                setDateRange(update);
                            }}
                            isClearable={true}
                            placeholderText="📅 Выберите период"
                            className="custom-date-input"
                            dateFormat="dd.MM.yyyy"
                            locale="ru"
                            monthsShown={1}
                        />
                    </div>

                    {/* Фильтр Компаний */}
                    <div className="d-flex bg-card rounded-pill p-1 border" style={{borderColor: 'var(--border-color)', background: 'var(--bg-card)'}}>
                        {['All', 'Алабуга Политех', 'ОЭЗ Алабуга'].map(company => (
                            <button
                                key={company}
                                className={`filter-btn border-0 ${selectedCompany === company ? 'active' : ''}`}
                                onClick={() => setSelectedCompany(company)}
                            >
                                {company === 'All' ? 'Все' : company}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* KPI КАРТОЧКИ */}
            <div className="row g-4 mb-5">
                <div className="col-lg-3 col-md-6">
                    <div className="stat-card">
                        <div className="stat-label">Средний рейтинг</div>
                        <div className={`stat-value ${parseFloat(analytics.widgets.avgRating) >= 4.5 ? 'text-success' : parseFloat(analytics.widgets.avgRating) < 3.5 ? 'text-danger' : 'text-primary'}`}>
                            {analytics.widgets.avgRating}
                        </div>
                        <div className="small" style={{color: 'var(--text-muted)'}}>Активные отзывы</div>
                        <div className="stat-icon-bg">⭐</div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="stat-card">
                        <div className="stat-label">NPS (Лояльность)</div>
                        <div className="stat-value text-main">{analytics.widgets.nps}%</div>
                        <div className="progress mt-2" style={{height: '6px', backgroundColor: 'var(--border-color)'}}>
                            <div className="progress-bar bg-success" role="progressbar" style={{width: `${Math.max(0, analytics.widgets.nps)}%`}}></div>
                        </div>
                        <div className="stat-icon-bg">❤️</div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="stat-card" style={{borderLeft: '4px solid #6c757d'}}>
                        <div className="stat-label text-secondary">В архиве / Удалено</div>
                        <div className="stat-value text-secondary">{analytics.widgets.totalArchived}</div>
                        <div className="small" style={{color: 'var(--text-muted)'}}>Исключены из статистики</div>
                        <div className="stat-icon-bg">🗑️</div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="stat-card">
                        <div className="stat-label">Всего активных</div>
                        <div className="stat-value text-main">{analytics.widgets.totalActive}</div>
                        <div className="small" style={{color: 'var(--text-muted)'}}>В указанный период</div>
                        <div className="stat-icon-bg">💬</div>
                    </div>
                </div>
            </div>

            {/* ГРАФИКИ */}
            <div className="row g-4 mb-4">
                <div className="col-lg-8">
                    <div className="chart-box">
                        <div className="chart-title">
                            <span>📈 Динамика активных отзывов</span>
                        </div>
                        <div style={{height: '350px'}}>
                            <Line data={lineChartData} options={commonChartOptions} />
                        </div>
                    </div>
                </div>

                <div className="col-lg-4">
                    <div className="chart-box d-flex flex-column">
                        <div className="chart-title">
                            <span>📊 Оценки</span>
                        </div>
                        <div style={{height: '200px', marginBottom: '20px'}}>
                            <Bar
                                data={starsData}
                                options={{
                                    indexAxis: 'y',
                                    maintainAspectRatio: false,
                                    plugins: { legend: { display: false } },
                                    scales: { x: { display: false }, y: { display: false } }
                                }}
                            />
                        </div>

                        <div className="chart-title border-top pt-4" style={{borderColor: 'var(--border-color)'}}>
                            <span>🌍 Источники</span>
                        </div>
                        <div style={{height: '150px', display: 'flex', justifyContent: 'center'}}>
                            <Doughnut data={doughnutData} options={{ maintainAspectRatio: false, plugins: { legend: { labels: { color: chartTextColor } } } }} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="text-center mt-5">
                <button className="btn btn-link text-decoration-none fw-bold" onClick={() => navigate('/feed')}>
                    Перейти к списку отзывов →
                </button>
            </div>
        </div>
    );
};

export default Dashboard;