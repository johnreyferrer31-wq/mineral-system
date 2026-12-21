import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageSquare, Send } from 'lucide-react';
import { getFeedbackList, getOrders, submitFeedback } from '../../services/firestoreService';
import { isFirebaseConfigured } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function FeedbackPage() {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ average_rating: 0, total_reviews: 0 });
  const [completedOrders, setCompletedOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [orderId, setOrderId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadFeedback = async () => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const fbData = await getFeedbackList();
      setReviews(fbData.items || []);
      setStats(fbData.stats || { average_rating: 0, total_reviews: 0 });

      if (isAuthenticated && user?.id) {
        const completed = await getOrders({ userId: user.id, status: 'Completed' });
        const eligible = completed.filter((o) => !o.has_feedback);
        setCompletedOrders(eligible);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, [isAuthenticated, user?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!comment.trim()) {
      setError('Please write your feedback comment.');
      return;
    }
    setSubmitting(true);
    try {
      await submitFeedback({
        user,
        orderId: orderId || null,
        rating,
        comment: comment.trim(),
      });
      setSuccess('Thank you! Your feedback has been submitted.');
      setComment('');
      setOrderId('');
      await loadFeedback();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#064B7A]">Customer Feedback &amp; Ratings</h1>
          <p className="mt-1 text-sm text-slate-600">
            See what our customers say about AquaPure water quality and delivery.
          </p>
        </div>

        <div className="card flex items-center gap-3 px-5 py-3">
          <div className="flex items-center gap-1 text-amber-400">
            <Star className="h-6 w-6 fill-current" />
          </div>
          <div>
            <p className="text-xl font-extrabold text-[#064B7A]">
              {stats.average_rating || '0.0'} / 5.0
            </p>
            <p className="text-xs text-slate-500">{stats.total_reviews} verified reviews</p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Submit Form */}
        <div className="card h-fit p-6">
          <h2 className="text-lg font-bold text-slate-900">Share Your Experience</h2>
          {!isAuthenticated ? (
            <div className="mt-4 rounded-xl bg-[#EAF6FF] p-4 text-sm text-[#064B7A]">
              <p>Please log in to submit a rating and review.</p>
              <Link to="/login" className="btn-primary mt-3 w-full text-xs">
                Sign In to Review
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div>
              )}
              {success && (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700">{success}</div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Rating
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`rounded-lg p-1.5 transition-colors ${
                        star <= rating ? 'text-amber-400' : 'text-slate-300'
                      }`}
                    >
                      <Star className="h-6 w-6 fill-current" />
                    </button>
                  ))}
                </div>
              </div>

              {completedOrders.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Link to Completed Order (Optional)
                  </label>
                  <select
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    className="input-field"
                  >
                    <option value="">General Station Review</option>
                    {completedOrders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.order_number} ({formatDate(o.created_at)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Your Feedback *
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How was the water taste, container cleanliness, and delivery speed?"
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </form>
          )}
        </div>

        {/* Reviews List */}
        <div className="space-y-4 lg:col-span-2">
          {loading ? (
            <LoadingSpinner label="Loading reviews..." />
          ) : reviews.length === 0 ? (
            <div className="card p-12 text-center">
              <MessageSquare className="mx-auto h-12 w-12 text-[#0875B9]/40" />
              <p className="mt-3 text-sm text-slate-500">No reviews yet. Be the first!</p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="card p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{rev.customer_name}</p>
                    <p className="text-xs text-slate-400">
                      {formatDate(rev.created_at)}
                      {rev.order_number ? ` • Order ${rev.order_number}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{rev.comment}</p>
                {rev.admin_reply && (
                  <div className="mt-4 rounded-xl bg-[#EAF6FF] p-3 text-xs text-[#064B7A]">
                    <span className="font-bold">AquaPure Reply:</span> {rev.admin_reply}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
