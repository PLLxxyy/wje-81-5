import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { concertApi } from '../api';
import { useAuthStore } from '../store/auth';

interface TicketTier {
  id: number;
  name: string;
  price: number;
  total_seats: number;
  sold_seats: number;
  color?: string;
}

interface Concert {
  id: number;
  title: string;
  artist: string;
  city: string;
  venue: string;
  date: string;
  time: string;
  description?: string;
  poster_url?: string;
  status: string;
  tiers: TicketTier[];
}

interface Review {
  id: number;
  user_id: number;
  concert_id: number;
  rating: number;
  content?: string;
  status: string;
  created_at: string;
  username: string;
}

export default function ConcertDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [concert, setConcert] = useState<Concert | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const token = useAuthStore((state) => state.token);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotal, setReviewTotal] = useState(0);

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const fetchConcert = async () => {
      if (!id) return;
      try {
        const response = await concertApi.getConcert(parseInt(id));
        setConcert(response.data);
      } catch (error) {
        console.error('获取演唱会详情失败:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchConcert();
  }, [id]);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!id) return;
      setReviewsLoading(true);
      try {
        const response = await concertApi.getReviews(parseInt(id), { page: reviewPage, limit: 5 });
        setReviews(response.data.reviews);
        setAvgRating(response.data.avgRating);
        setReviewCount(response.data.reviewCount);
        setReviewTotal(response.data.total);
      } catch (error) {
        console.error('获取评价失败:', error);
      } finally {
        setReviewsLoading(false);
      }
    };
    fetchReviews();
  }, [id, reviewPage]);

  useEffect(() => {
    const fetchMyReview = async () => {
      if (!id || !token) return;
      try {
        const response = await concertApi.getMyReview(parseInt(id));
        setMyReview(response.data.review);
        if (response.data.review) {
          setRating(response.data.review.rating);
          setContent(response.data.review.content || '');
        }
      } catch (error) {
        console.error('获取我的评价失败:', error);
      }
    };
    fetchMyReview();
  }, [id, token]);

  const handleBuyTickets = () => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (selectedTier === null) {
      alert('请选择票档');
      return;
    }
    navigate(`/concert/${id}/select-seats?tier=${selectedTier}&qty=${quantity}`);
  };

  const handleSubmitReview = async () => {
    if (!id || !token) return;
    if (rating < 1 || rating > 5) {
      alert('请选择评分');
      return;
    }
    setSubmitting(true);
    try {
      if (isEditing && myReview) {
        await concertApi.updateReview(parseInt(id), { rating, content: content.trim() || undefined });
        alert('评价更新成功');
      } else {
        await concertApi.submitReview(parseInt(id), { rating, content: content.trim() || undefined });
        alert('评价提交成功');
      }
      setShowReviewForm(false);
      setIsEditing(false);
      const [reviewsRes, myReviewRes] = await Promise.all([
        concertApi.getReviews(parseInt(id), { page: reviewPage, limit: 5 }),
        concertApi.getMyReview(parseInt(id))
      ]);
      setReviews(reviewsRes.data.reviews);
      setAvgRating(reviewsRes.data.avgRating);
      setReviewCount(reviewsRes.data.reviewCount);
      setReviewTotal(reviewsRes.data.total);
      setMyReview(myReviewRes.data.review);
      if (myReviewRes.data.review) {
        setRating(myReviewRes.data.review.rating);
        setContent(myReviewRes.data.review.content || '');
      }
    } catch (error: any) {
      alert(error.response?.data?.error || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!id || !token || !myReview) return;
    if (!confirm('确定要删除您的评价吗？')) return;
    try {
      await concertApi.deleteReview(parseInt(id));
      alert('评价删除成功');
      setMyReview(null);
      setRating(5);
      setContent('');
      const reviewsRes = await concertApi.getReviews(parseInt(id), { page: reviewPage, limit: 5 });
      setReviews(reviewsRes.data.reviews);
      setAvgRating(reviewsRes.data.avgRating);
      setReviewCount(reviewsRes.data.reviewCount);
      setReviewTotal(reviewsRes.data.total);
    } catch (error: any) {
      alert(error.response?.data?.error || '删除失败');
    }
  };

  const renderStars = (value: number, interactive = false, onChange?: (v: number) => void) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => interactive && onChange && onChange(star)}
            className={`text-2xl ${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform`}
            disabled={!interactive}
          >
            {star <= value ? '⭐' : '☆'}
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!concert) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 text-lg">演唱会不存在</p>
        <Link to="/" className="text-primary-600 hover:underline mt-4 inline-block">返回列表</Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/" className="text-gray-500 hover:text-primary-600 mb-6 inline-flex items-center gap-2">
        <span>←</span> 返回列表
      </Link>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="aspect-[3/4] bg-gradient-to-br from-primary-400 to-primary-600">
              {concert.poster_url ? (
                <img
                  src={concert.poster_url}
                  alt={concert.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white text-8xl">
                  🎵
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 p-8">
            <div className="mb-6">
              <span className="inline-block px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium mb-3">
                {concert.artist}
              </span>
              <h1 className="text-3xl font-bold text-gray-800 mb-4">{concert.title}</h1>
              
              <div className="space-y-3 text-gray-600">
                <div className="flex items-center gap-3">
                  <span className="text-xl">📅</span>
                  <span className="text-lg">{concert.date} {concert.time}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xl">📍</span>
                  <span className="text-lg">{concert.city} · {concert.venue}</span>
                </div>
              </div>
            </div>

            {concert.description && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">演出介绍</h3>
                <p className="text-gray-600 leading-relaxed">{concert.description}</p>
              </div>
            )}

            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">选择票档</h3>
              <div className="space-y-3">
                {concert.tiers.map(tier => {
                  const remaining = tier.total_seats - tier.sold_seats;
                  const isSoldOut = remaining <= 0;
                  const isSelected = selectedTier === tier.id;
                  
                  return (
                    <div
                      key={tier.id}
                      onClick={() => !isSoldOut && setSelectedTier(tier.id)}
                      className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${
                        isSoldOut 
                          ? 'bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-primary-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-4 h-4 rounded-full" 
                            style={{ backgroundColor: tier.color || '#ccc' }}
                          ></div>
                          <span className="font-medium text-gray-800">{tier.name}</span>
                          {isSoldOut && (
                            <span className="px-2 py-0.5 bg-gray-200 text-gray-500 text-xs rounded">已售罄</span>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold text-red-500">¥{tier.price}</div>
                          <div className="text-xs text-gray-500">剩余 {remaining} 张</div>
                        </div>
                      </div>
                      <div className="mt-2 bg-gray-200 rounded-full h-2 overflow-hidden">
                        <div 
                          className="h-full bg-primary-500 transition-all"
                          style={{ width: `${(tier.sold_seats / tier.total_seats) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedTier !== null && (
              <div className="bg-gray-50 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-gray-600">购票数量</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setQuantity(q => Math.max(1, q - 1))}
                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 transition-colors"
                    >
                      -
                    </button>
                    <span className="text-xl font-bold w-8 text-center">{quantity}</span>
                    <button
                      onClick={() => setQuantity(q => Math.min(10, q + 1))}
                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t">
                  <span className="text-gray-600">应付总额</span>
                  <span className="text-2xl font-bold text-red-500">
                    ¥{(concert.tiers.find(t => t.id === selectedTier)?.price || 0) * quantity}
                  </span>
                </div>
              </div>
            )}

            <button
              onClick={handleBuyTickets}
              disabled={selectedTier === null}
              className="w-full py-4 bg-primary-600 text-white text-lg font-medium rounded-xl hover:bg-primary-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {token ? '选座购票' : '登录后购票'}
            </button>
          </div>
        </div>
      </div>

      {concert.status === 'completed' && (
        <div className="mt-8 bg-white rounded-2xl shadow-sm p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">用户评价</h2>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-3xl font-bold text-yellow-500">{avgRating}</span>
                {renderStars(Math.round(avgRating))}
                <span className="text-gray-500">({reviewCount} 条评价)</span>
              </div>
            </div>
            {token && !myReview && !showReviewForm && (
              <button
                onClick={() => setShowReviewForm(true)}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                写评价
              </button>
            )}
          </div>

          {showReviewForm && (
            <div className="bg-gray-50 rounded-xl p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4">
                {isEditing ? '编辑评价' : '发表评价'}
              </h3>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">评分</label>
                {renderStars(rating, true, setRating)}
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">评价内容（可选）</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="分享您的观演体验..."
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  maxLength={500}
                />
                <div className="text-right text-sm text-gray-500 mt-1">
                  {content.length}/500
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleSubmitReview}
                  disabled={submitting || rating < 1}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  {submitting ? '提交中...' : isEditing ? '更新评价' : '提交评价'}
                </button>
                <button
                  onClick={() => {
                    setShowReviewForm(false);
                    setIsEditing(false);
                    if (myReview) {
                      setRating(myReview.rating);
                      setContent(myReview.content || '');
                    }
                  }}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
          )}

          {myReview && !showReviewForm && (
            <div className="bg-primary-50 rounded-xl p-6 mb-6 border border-primary-200">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center text-white font-bold">
                    {myReview.username.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">{myReview.username}</div>
                    <div className="text-sm text-gray-500">我的评价 · {new Date(myReview.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setIsEditing(true);
                      setShowReviewForm(true);
                    }}
                    className="text-sm text-primary-600 hover:text-primary-700"
                  >
                    编辑
                  </button>
                  <button
                    onClick={handleDeleteReview}
                    className="text-sm text-red-500 hover:text-red-600"
                  >
                    删除
                  </button>
                </div>
              </div>
              <div className="mb-2">{renderStars(myReview.rating)}</div>
              {myReview.content && (
                <p className="text-gray-700">{myReview.content}</p>
              )}
            </div>
          )}

          {reviewsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto"></div>
            </div>
          ) : reviews.length > 0 ? (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="border-b border-gray-100 pb-4 last:border-0">
                  <div className="flex items-start gap-3 mb-2">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 font-bold">
                      {review.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-800">{review.username}</span>
                        <span className="text-sm text-gray-500">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="my-1">{renderStars(review.rating)}</div>
                      {review.content && (
                        <p className="text-gray-700">{review.content}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {reviewTotal > 5 && (
                <div className="flex justify-center gap-2 mt-6">
                  <button
                    onClick={() => setReviewPage((p) => Math.max(1, p - 1))}
                    disabled={reviewPage === 1}
                    className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    上一页
                  </button>
                  <span className="px-4 py-2">
                    第 {reviewPage} 页 / 共 {Math.ceil(reviewTotal / 5)} 页
                  </span>
                  <button
                    onClick={() => setReviewPage((p) => p + 1)}
                    disabled={reviewPage * 5 >= reviewTotal}
                    className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    下一页
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-2">💬</div>
              <p>暂无评价，快来分享您的观演体验吧！</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
