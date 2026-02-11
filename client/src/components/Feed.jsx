import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { Modal, Button, Form } from 'react-bootstrap';

const Feed = ({ token, role, onLogout, theme }) => {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCompany, setSelectedCompany] = useState('All');

    // Modal state
    const [showModal, setShowModal] = useState(false);
    const [selectedReview, setSelectedReview] = useState(null);
    const [reportReason, setReportReason] = useState('Такого клиента у нас не было');
    const [isSending, setIsSending] = useState(false);

    // НЕДОСТАЮЩЕЕ СОСТОЯНИЕ (Добавлено):
    const [reportComment, setReportComment] = useState('');

    const api = axios.create({
        baseURL: 'http://localhost:3000/api',
        headers: { Authorization: `Bearer ${token}` }
    });

    useEffect(() => {
        fetchReviews();
    }, []);

    const fetchReviews = async () => {
        try {
            const res = await api.get('/analytics');
            setReviews(res.data.rawReviews || []);
        } catch (err) {
            console.error("Ошибка при загрузке:", err);
        } finally {
            setLoading(false);
        }
    };

    const filteredReviews = useMemo(() => {
        const base = reviews
            .filter(r => selectedCompany === 'All' || r.company_name === selectedCompany)
            .sort((a, b) => new Date(b.created_at_source) - new Date(a.created_at_source));

        const seen = new Set();
        const unique = [];

        base.forEach(review => {
            const fingerprint = review.id
                ? review.id
                : `${review.author_name}-${review.content}-${review.created_at_source}`;

            if (!seen.has(fingerprint)) {
                seen.add(fingerprint);
                unique.push(review);
            }
        });

        return unique;
    }, [reviews, selectedCompany]);

    const handleOpenReport = (review) => {
        setSelectedReview(review);
        setReportReason('Такого клиента у нас не было');
        setReportComment(''); // Сбрасываем текст при открытии
        setShowModal(true);
    };

    const handleSubmitReport = async () => {
        if (!reportComment.trim()) {
            alert("Пожалуйста, опишите суть жалобы");
            return;
        }

        setIsSending(true);
        try {
            // Отправляем и причину, и комментарий
            await api.post(`/reviews/${selectedReview.id}/report`, {
                reason: reportReason,
                comment: reportComment
            });
            alert('✅ Жалоба успешно отправлена!');
            setShowModal(false);
            fetchReviews();
        } catch (err) {
            alert('Ошибка отправки: проверьте подключение к серверу');
        } finally {
            setIsSending(false);
        }
    };

    // Рендеринг звезд
    const renderStars = (rating) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <span key={i} style={{ color: i <= rating ? '#f59e0b' : '#d1d5db' }}>★</span>
            );
        }
        return <span style={{ fontSize: '1.1rem', letterSpacing: '2px' }}>{stars}</span>;
    };

    const getAvatarColor = (name) => {
        const colors = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6'];
        const index = name ? name.charCodeAt(0) % colors.length : 0;
        return colors[index];
    };

    const feedStyles = `
        .feed-container { max-width: 900px; margin: 0 auto; }
        .filter-pill { padding: 10px 24px; border-radius: 50px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-muted); cursor: pointer; transition: 0.2s; }
        .filter-pill.active { background: var(--primary); color: white; border-color: var(--primary); }
        .review-card { background: var(--bg-card); border-radius: 20px; padding: 24px; margin-bottom: 24px; box-shadow: var(--shadow); border: 1px solid var(--border-color); }
        .avatar-circle { width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; }
        .review-content { font-size: 1rem; color: var(--text-main); margin: 15px 0; white-space: pre-wrap; }
        .action-btn.danger { color: #ef4444; border: 1px solid #ef4444; border-radius: 8px; padding: 5px 12px; background: transparent; }
        .action-btn.danger:disabled { opacity: 0.5; color: var(--text-muted); border-color: var(--border-color); }
    `;

    if (loading) return <div className="text-center mt-5 pt-5"><div className="spinner-border text-primary" role="status"></div></div>;

    return (
        <div className="feed-container">
            <style>{feedStyles}</style>

            <div className="d-flex justify-content-between align-items-end mb-4">
                <div>
                    <h2 className="fw-bold m-0" style={{color: 'var(--text-main)'}}>📝 Лента отзывов</h2>
                </div>
                <div className="text-end">
                    <div className="fw-bold" style={{fontSize: '2rem', color: 'var(--primary)'}}>{filteredReviews.length}</div>
                    <div className="small text-muted">отзывов</div>
                </div>
            </div>

            <div className="d-flex gap-2 mb-4">
                {['All', 'Алабуга Политех', 'ОЭЗ Алабуга'].map(company => (
                    <button key={company} className={`filter-pill ${selectedCompany === company ? 'active' : ''}`} onClick={() => setSelectedCompany(company)}>
                        {company === 'All' ? 'Все' : company}
                    </button>
                ))}
            </div>

            <div className="reviews-list">
                {filteredReviews.map(r => (
                    <div key={r.id} className="review-card">
                        <div className="d-flex justify-content-between align-items-start">
                            <div className="d-flex gap-3">
                                <div className="avatar-circle" style={{backgroundColor: getAvatarColor(r.author_name)}}>{r.author_name?.[0] || '?'}</div>
                                <div>
                                    <h5 className="m-0 fw-bold">{r.author_name || 'Аноним'}</h5>
                                    <div>{renderStars(r.rating)} <span className="text-muted small">• {new Date(r.created_at_source).toLocaleDateString()}</span></div>
                                </div>
                            </div>
                            <div className="badge bg-light text-primary border">{r.source}</div>
                        </div>
                        <div className="review-content">{r.content || <em>Без текста</em>}</div>
                        <div className="d-flex justify-content-between align-items-center pt-3 border-top">
                            <span className="small text-muted">🏢 {r.company_name}</span>
                            {['admin', 'manager'].includes(role) && (
                                <button onClick={() => handleOpenReport(r)} className="action-btn danger" disabled={r.status === 'reported'}>
                                    {r.status === 'reported' ? 'Жалоба отправлена' : '🚩 Пожаловаться'}
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <Modal show={showModal} onHide={() => setShowModal(false)} centered>
                <Modal.Header closeButton style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>
                    <Modal.Title className="fw-bold">Пожаловаться на отзыв</Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>
                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-bold">ПРИЧИНА</Form.Label>
                        <Form.Select value={reportReason} onChange={e => setReportReason(e.target.value)}>
                            <option value="Такого клиента у нас не было">Такого клиента у нас не было</option>
                            <option value="В отзыве оскорбления/мат">В отзыве оскорбления/мат</option>
                            <option value="Отзыв написан с чужих слов">Отзыв написан с чужих слов</option>
                            <option value="Отзыв бывшего работника">Отзыв бывшего работника</option>
                            <option value="Клиент сам отказался от покупки">Клиент сам отказался от покупки</option>
                        </Form.Select>
                    </Form.Group>

                    <Form.Group>
                        <Form.Label className="small fw-bold">СУТЬ ЖАЛОБЫ</Form.Label>
                        <Form.Control
                            as="textarea" rows={4}
                            placeholder="Опишите суть жалобы своими словами"
                            value={reportComment} // Теперь переменная определена!
                            onChange={e => setReportComment(e.target.value)} // Теперь функция определена!
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer style={{ background: 'var(--bg-card)' }}>
                    <Button variant="primary" className="w-100 py-2 fw-bold" onClick={handleSubmitReport} disabled={isSending}>
                        {isSending ? 'Отправка...' : 'Отправить'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default Feed;