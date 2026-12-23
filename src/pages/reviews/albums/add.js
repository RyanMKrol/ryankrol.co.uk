import { useState } from 'react';
import { useRouter } from 'next/router';
import StarRating from '../../../components/StarRating';
import CoverImageField from '../../../components/CoverImageField';
import MarkdownEditor from '../../../components/MarkdownEditor';
import Markdown from '../../../components/Markdown';
import HiddenUsername from '../../../components/HiddenUsername';

export default function AddAlbumReview() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    artist: '',
    thumbnail: '',
    rating: 0,
    highlights: '',
    password: ''
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRatingChange = (rating) => {
    setFormData({
      ...formData,
      rating
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch('/api/reviews/albums/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage('Album review added successfully!');
        setMessageType('success');
        setTimeout(() => {
          router.push('/reviews/albums');
        }, 2000);
      } else {
        setMessage(result.message || 'Error adding review');
        setMessageType('error');
      }
    } catch (error) {
      setMessage('Error adding review');
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="review-container">
      <h1 className="page-title">add album review</h1>

      <div className="collection-form-card">
        {message && (
          <div className={`collection-form-message ${messageType === 'success' ? 'collection-form-message-success' : 'collection-form-message-error'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="title">Title</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className="collection-form-input"
              placeholder="Album title..."
              required
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="artist">Artist</label>
            <input
              type="text"
              id="artist"
              name="artist"
              value={formData.artist}
              onChange={handleInputChange}
              className="collection-form-input"
              placeholder="Artist name..."
              required
            />
          </div>

          <CoverImageField
            value={formData.thumbnail}
            onChange={handleInputChange}
            alt={formData.title}
          />

          <div className="collection-form-group">
            <label className="collection-form-label">Rating</label>
            <StarRating rating={formData.rating} onRatingChange={handleRatingChange} />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="highlights">Highlights</label>
            <MarkdownEditor
              id="highlights"
              name="highlights"
              value={formData.highlights}
              onChange={handleInputChange}
              className="collection-form-textarea"
              placeholder="Share your favorite tracks from this album..."
              required
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label">Preview</label>
            <Markdown>{formData.highlights}</Markdown>
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="password">Password</label>
            <HiddenUsername />
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className="collection-form-input"
              required
            />
          </div>

          <button
            type="submit"
            className="collection-form-button"
            disabled={saving || formData.rating === 0}
          >
            {saving ? 'Adding Review...' : 'Add Review'}
          </button>
        </form>
      </div>
    </div>
  );
}
