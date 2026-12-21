/**
 * Optional cover image URL input with a small preview, shared by the album review and vinyl
 * add/edit forms. The value is saved as the record's `thumbnail` ('' when left blank).
 *
 * Props:
 *   value    - current URL
 *   onChange - input change handler (the input's name is `thumbnail`)
 *   alt      - alt text for the preview image
 */
export default function CoverImageField({ value, onChange, alt }) {
  const url = value.trim();

  return (
    <div className="collection-form-group">
      <label className="collection-form-label" htmlFor="thumbnail">Cover image URL (optional)</label>
      <input
        type="url"
        id="thumbnail"
        name="thumbnail"
        value={value}
        onChange={onChange}
        className="collection-form-input"
        placeholder="https://..."
      />
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt || 'Cover preview'} className="cover-field-preview" width={80} height={80} />
      )}

      <style jsx>{`
        .cover-field-preview {
          display: block;
          margin-top: 0.75rem;
          object-fit: cover;
          border-radius: var(--radius-cover);
        }
      `}</style>
    </div>
  );
}
