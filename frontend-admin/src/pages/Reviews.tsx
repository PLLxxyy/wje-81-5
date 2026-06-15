import { useState, useEffect } from 'react';
import { adminApi, concertApi } from '../api';

interface Review {
  id: number;
  user_id: number;
  concert_id: number;
  rating: number;
  content?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  title: string;
  artist: string;
  username: string;
}

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: '待审核', color: 'bg-yellow-100 text-yellow-700' },
  approved: { label: '已通过', color: 'bg-green-100 text-green-700' },
  rejected: { label: '已拒绝', color: 'bg-red-100 text-red-700' },
};

const renderStars = (value: number) => {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className="text-sm">
          {star <= value ? '⭐' : '☆'}
        </span>
      ))}
    </div>
  );
};

export default function Reviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [concerts, setConcerts] = useState<any[]>([]);
  const [selectedConcert, setSelectedConcert] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  useEffect(() => {
    const fetchConcerts = async () => {
      try {
        const response = await concertApi.getConcerts({ limit: 100 });
        setConcerts(response.data.concerts);
      } catch (error) {
        console.error('获取演唱会列表失败:', error);
      }
    };
    fetchConcerts();
  }, []);

  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);
      try {
        const params: any = { page, limit };
        if (selectedConcert) params.concertId = parseInt(selectedConcert);
        if (selectedStatus) params.status = selectedStatus;
        
        const response = await adminApi.getReviews(params);
        setReviews(response.data.reviews);
        setTotal(response.data.total);
      } catch (error) {
        console.error('获取评价列表失败:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [page, selectedConcert, selectedStatus]);

  const handleUpdateStatus = async (id: number, status: string) => {
    if (!confirm(`确定要将该评价标记为「${statusMap[status].label}」吗？`)) return;
    try {
      await adminApi.updateReviewStatus(id, status);
      alert('状态更新成功');
      
      const params: any = { page, limit };
      if (selectedConcert) params.concertId = parseInt(selectedConcert);
      if (selectedStatus) params.status = selectedStatus;
      const response = await adminApi.getReviews(params);
      setReviews(response.data.reviews);
    } catch (err: any) {
      alert(err.response?.data?.error || '操作失败，请重试');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该评价吗？此操作不可恢复。')) return;
    try {
      await adminApi.deleteReview(id);
      alert('删除成功');
      
      const params: any = { page, limit };
      if (selectedConcert) params.concertId = parseInt(selectedConcert);
      if (selectedStatus) params.status = selectedStatus;
      const response = await adminApi.getReviews(params);
      setReviews(response.data.reviews);
      setTotal(response.data.total);
    } catch (err: any) {
      alert(err.response?.data?.error || '删除失败，请重试');
    }
  };

  const totalPages = Math.ceil(total / limit);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">评价管理</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">演唱会：</label>
            <select
              value={selectedConcert}
              onChange={(e) => { setSelectedConcert(e.target.value); setPage(1); }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
            >
              <option value="">全部</option>
              {concerts.map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">状态：</label>
            <select
              value={selectedStatus}
              onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
            >
              <option value="">全部</option>
              <option value="pending">待审核</option>
              <option value="approved">已通过</option>
              <option value="rejected">已拒绝</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700">ID</th>
              <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700">演唱会</th>
              <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700">用户</th>
              <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700">评分</th>
              <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700">内容</th>
              <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700">状态</th>
              <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700">时间</th>
              <th className="px-4 py-4 text-right text-sm font-semibold text-gray-700">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {reviews.map(review => (
              <tr key={review.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-4 font-mono text-sm text-gray-600">#{review.id}</td>
                <td className="px-4 py-4">
                  <div className="font-medium text-gray-800">{review.title}</div>
                  <div className="text-xs text-gray-500">{review.artist}</div>
                </td>
                <td className="px-4 py-4 text-gray-700">{review.username}</td>
                <td className="px-4 py-4">{renderStars(review.rating)}</td>
                <td className="px-4 py-4 max-w-xs">
                  <div className="text-sm text-gray-700 truncate">
                    {review.content || <span className="text-gray-400 italic">无内容</span>}
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusMap[review.status].color}`}>
                    {statusMap[review.status].label}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-gray-500">
                  {new Date(review.created_at).toLocaleString('zh-CN')}
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center justify-end gap-2">
                    {review.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(review.id, 'approved')}
                          className="px-3 py-1.5 text-sm text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        >
                          通过
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(review.id, 'rejected')}
                          className="px-3 py-1.5 text-sm text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                        >
                          拒绝
                        </button>
                      </>
                    )}
                    {review.status === 'rejected' && (
                      <button
                        onClick={() => handleUpdateStatus(review.id, 'approved')}
                        className="px-3 py-1.5 text-sm text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      >
                        恢复
                      </button>
                    )}
                    {review.status === 'approved' && (
                      <button
                        onClick={() => handleUpdateStatus(review.id, 'rejected')}
                        className="px-3 py-1.5 text-sm text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                      >
                        拒绝
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(review.id)}
                      className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {reviews.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            暂无评价数据
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            上一页
          </button>
          <span className="text-gray-600 px-4">
            第 {page} / {totalPages} 页，共 {total} 条
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}
