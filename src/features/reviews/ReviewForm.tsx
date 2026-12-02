import { useId, useState } from 'react'
import type { Category } from '../../data/places'
import { RatingInput } from './RatingInput'
import type { Review, ReviewInput } from './reviewStore'

type Props = {
  category: Category
  review?: Review
  onSubmit: (input: ReviewInput) => void
  onCancel: () => void
}

export function ReviewForm({ category, review, onSubmit, onCancel }: Props) {
  const contentId = useId()
  const [text, setText] = useState(review?.text ?? '')
  const [rating, setRating] = useState(String(review?.rating ?? 5))
  const [error, setError] = useState('')
  return <form className="review-form" onSubmit={(event) => {
    event.preventDefault()
    try {
      onSubmit({ text, rating: category === 'restaurant' ? Number(rating) : undefined })
    } catch (failure) {
      setError((failure as Error).message)
    }
  }}>
    {category === 'restaurant' && <RatingInput value={rating} onChange={setRating} />}
    <div className="field">
      <label htmlFor={contentId}>리뷰 내용</label>
      <textarea id={contentId} className="control" value={text} onChange={(event) => setText(event.target.value)} maxLength={1000}
        placeholder="직접 가보고 느낀 점을 남겨 주세요." required />
    </div>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="button-row">
      <button className="button primary" type="submit">{review ? '수정 저장' : '리뷰 등록'}</button>
      <button className="button" type="button" onClick={onCancel}>취소</button>
    </div>
  </form>
}
