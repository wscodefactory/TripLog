import { Star } from 'lucide-react'
import { validRating } from './reviewStore'

export function RatingInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const rating = Number(value)
  return <fieldset className="rating-field">
    <legend>별점</legend>
    <div className="rating-controls">
      <div className="star-picker" role="group" aria-label="별을 눌러 별점 선택">
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.max(0, Math.min(1, rating - star + 1)) * 100
          return <div className="star-choice" key={star}>
            <Star size={27} aria-hidden="true" />
            <span className="star-fill" style={{ width: fill + '%' }}><Star size={27} fill="currentColor" aria-hidden="true" /></span>
            {star > 1 && <button type="button" className="star-half" aria-label={(star - .5) + '점 선택'}
              aria-pressed={rating === star - .5} onClick={() => onChange(String(star - .5))} />}
            <button type="button" className={star === 1 ? 'star-full first' : 'star-full'} aria-label={star + '점 선택'}
              aria-pressed={rating === star} onClick={() => onChange(String(star))} />
          </div>
        })}
      </div>
      <label className="rating-number"><input aria-label="별점 직접 입력" className="control" type="number" min={1} max={5} step={0.5}
        required value={value} onChange={(event) => onChange(event.target.value)} /><span>/ 5점</span></label>
    </div>
    <p className="note">{value && !validRating(rating) ? '1~5점 사이에서 0.5점 단위로 입력해 주세요.' : '별을 누르거나 점수를 직접 입력할 수 있어요.'}</p>
  </fieldset>
}
