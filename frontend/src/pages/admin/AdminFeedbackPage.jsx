import React, { useEffect, useState } from 'react';
import { Star, MessageSquare } from 'lucide-react';
import { getFeedbackList, replyFeedback } from '../../services/firestoreService';
import { formatDateTime } from '../../utils/format';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminFeedbackPage() {
  const [items, setItems] = useState([]);
  const [ratingFilter, setRatingFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [replyMap, setReplyMap] = useState({});

  const loadFeedback = async () => {
    setLoading(true);
    try {
      const fbData = await getFeedbackList(ratingFilter);
      setItems(fbData.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, [ratingFilter]);

  const handleSaveReply = async (id) => {
    await replyFeedback(id, replyMap[id] ?? '');
    await loadFeedback();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#064B7A]">Customer Feedback</h1>
          <p className="text-sm text-slate-500">Monitor ratings and respond to customer reviews.</p>
        </div>

        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All Ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={r}>
              {r} Stars
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading customer feedback..." />
      ) : items.length === 0 ? (
        <div className="card p-10 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No feedback found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((fb) => (
            <div key={fb.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{fb.customer_name}</span>
                  <span className="ml-2 text-xs text-slate-400">
                    {formatDateTime(fb.created_at)}
                    {fb.order_number ? ` • ${fb.order_number}` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: fb.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-700">{fb.comment}</p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <input
                  type="text"
                  value={replyMap[fb.id] ?? fb.admin_reply ?? ''}
                  onChange={(e) => setReplyMap({ ...replyMap, [fb.id]: e.target.value })}
                  placeholder="Write an admin reply..."
                  className="input-field flex-1 !py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleSaveReply(fb.id)}
                  className="btn-secondary !px-3.5 !py-1.5 text-xs"
                >
                  Save Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
