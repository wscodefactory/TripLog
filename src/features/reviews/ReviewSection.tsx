import { useState } from 'react'
import { PencilLine, Star, ThumbsUp } from 'lucide-react'
import { Link } from '../../components/Link'
import type { Place } from '../../data/places'
import { deleteReview, saveReview, toggleReviewLike } from '../../lib/tripStore'
import type { User } from '../account/accountStore'
import { ReviewForm } from './ReviewForm'
import { likeCount, reviewSummary, sortedReviews } from './reviewStore'
import type { Review } from './reviewStore'

export function ReviewSection({ place, reviews, user }: { place: Place; reviews: Review[]; user: User | null }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const entries = sortedReviews(reviews, place.id)
  const { average } = reviewSummary(reviews, place)
  const loginHref = '/login?next=' + encodeURIComponent('/place/' + place.id)
  const isMember = user?.role === 'member'
  const run = (action: () => void) => {
    try {
      action()
      setError('')
    } catch (failure) {
      setError((failure as Error).message)
    }
  }

  return <section className="panel reviews-panel">
    <div className="reviews-heading">
      <div><h2>방문자 리뷰 <span>{entries.length}</span></h2><p className="note">좋아요가 많은 리뷰부터 보여드려요.</p></div>
      {average && <span className="average-rating"><Star size={18} fill="currentColor" /> {average} / 5</span>}
    </div>
    {!editing && (isMember
      ? <button type="button" className="button primary" onClick={() => setEditing('new')}><PencilLine size={16} /> 리뷰 쓰기</button>
      : !user && <Link className="button" href={loginHref}>로그인하고 리뷰 쓰기</Link>)}
    {editing === 'new' && <ReviewForm category={place.category} onCancel={() => setEditing(null)} onSubmit={(input) => {
      saveReview(user, place.id, input)
      setEditing(null)
    }} />}
    {error && <p role="alert" className="error">{error}</p>}
    {!entries.length && <p className="note">아직 등록된 리뷰가 없어요.</p>}
    <div className="reviews-list">
      {entries.map((review) => {
        const own = isMember && user.id === review.authorId
        const liked = isMember && review.likedBy.includes(user.id)
        const label = (liked ? '좋아요 취소' : '좋아요') + ' ' + likeCount(review)
        return <article className="review-entry" key={review.id}>
          <header>
            <div className="avatar">{review.author.slice(0, 1)}</div>
            <div><strong>{review.author}</strong><p className="note">{review.createdAt.slice(0, 10).replaceAll('-', '.')}</p></div>
            {place.category === 'restaurant' && review.rating !== undefined &&
              <span className="average-rating"><Star size={15} fill="currentColor" /> {review.rating.toFixed(1)}</span>}
          </header>
          {editing === review.id && own ? <ReviewForm category={place.category} review={review} onCancel={() => setEditing(null)}
            onSubmit={(input) => { saveReview(user, place.id, input, review.id); setEditing(null) }} /> : <>
            <p className="review-text">{review.text}</p>
            <div className="button-row">
              {own ? <>
                <button className="button" type="button" onClick={() => setEditing(review.id)}>수정</button>
                <button className="button danger" type="button" onClick={() => {
                  if (window.confirm('내 리뷰를 삭제할까요?')) run(() => deleteReview(user, review.id))
                }}>삭제</button>
                <span className="review-like-count"><ThumbsUp size={15} /> {likeCount(review)}</span>
              </> : isMember ?
                <button className={'button like-button' + (liked ? ' liked' : '')} type="button" aria-label={label}
                  aria-pressed={liked} onClick={() => run(() => toggleReviewLike(user, review.id))}><ThumbsUp size={15} /> {likeCount(review)}</button>
                : <span className="review-like-count"><ThumbsUp size={15} /> {likeCount(review)}</span>}
            </div>
          </>}
        </article>
      })}
    </div>
  </section>
}
