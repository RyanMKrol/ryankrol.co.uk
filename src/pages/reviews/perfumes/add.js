import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import PipMeter from '../../../components/PipMeter';
import { LongevitySlider, ProjectionSlider, SeasonsCheckboxes, ApplicationSpotsSprayer, OwnershipPicker } from '../../../components/PerfumeCharacteristics';
import MarkdownEditor from '../../../components/MarkdownEditor';
import Markdown from '../../../components/Markdown';
import HiddenUsername from '../../../components/HiddenUsername';
import { hasTimeOfDay } from '../../../lib/perfumes';

const PERFUME_TYPES = ['EDP', 'EDT', 'Parfum'];

export default function AddPerfumeReview() {
  const [formData, setFormData] = useState({
    title: '',
    designer: '',
    type: PERFUME_TYPES[0],
    rating: 0,
    description: '',
    ownership: 'Sample',
    longevity: 0,
    projection: 1,
    seasons: [],
    applicationSpots: [],
    fragranticaUrl: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [timeOfDayError, setTimeOfDayError] = useState(false);
  const [designerSuggestions, setDesignerSuggestions] = useState([]);
  const [hoveredRating, setHoveredRating] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const fetchDesigners = async () => {
      try {
        const response = await fetch('/api/reviews/perfumes');
        const result = await response.json();
        const reviews = Array.isArray(result) ? result : result.reviews || [];
        const designers = [...new Set(reviews.map((review) => review.designer).filter(Boolean))];
        setDesignerSuggestions(designers);
      } catch (error) {
        setDesignerSuggestions([]);
      }
    };

    fetchDesigners();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleRatingChange = (rating) => {
    setFormData({
      ...formData,
      rating,
    });
  };

  const handleLongevityChange = (e) => {
    setFormData({
      ...formData,
      longevity: parseInt(e.target.value, 10),
    });
  };

  const handleProjectionChange = (e) => {
    setFormData({
      ...formData,
      projection: parseInt(e.target.value, 10),
    });
  };

  const handleSeasonsChange = (seasons) => {
    setFormData({
      ...formData,
      seasons,
    });
  };

  const handleApplicationSpotsChange = (applicationSpots) => {
    setFormData({
      ...formData,
      applicationSpots,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasTimeOfDay(formData.seasons)) {
      setTimeOfDayError(true);
      setMessage('Pick day, night, or both before saving.');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/reviews/perfumes/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage('Perfume review added successfully!');
        setMessageType('success');
        setTimeout(() => {
          router.push('/reviews/perfumes');
        }, 2000);
      } else {
        setMessage(result.message || 'Error adding review');
        setMessageType('error');
      }
    } catch (error) {
      setMessage('Error adding review');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="review-container">
      <h1 className="page-title">add perfume review</h1>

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
              required
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="designer">Designer</label>
            <input
              type="text"
              id="designer"
              name="designer"
              value={formData.designer}
              onChange={handleInputChange}
              className="collection-form-input"
              list="designer-suggestions"
              autoComplete="off"
              required
            />
            <datalist id="designer-suggestions">
              {designerSuggestions.map((designer) => (
                <option key={designer} value={designer} />
              ))}
            </datalist>
          </div>

          <div className="collection-form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <label className="collection-form-label" htmlFor="type" style={{ display: 'inline', flexShrink: 0 }}>Type</label>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleInputChange}
              className="collection-form-input collection-form-select"
              style={{ width: 'auto' }}
              required
            >
              {PERFUME_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="rating">
              Rating (0-10): {hoveredRating || formData.rating}
            </label>
            <PipMeter
              value={formData.rating}
              onChange={handleRatingChange}
              onHoverChange={setHoveredRating}
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="description">Description</label>
            <MarkdownEditor
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className="collection-form-textarea"
              placeholder="Share your thoughts about this perfume..."
              required
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label">Preview</label>
            <Markdown>{formData.description}</Markdown>
          </div>

          <ApplicationSpotsSprayer value={formData.applicationSpots} onChange={handleApplicationSpotsChange} />

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="fragranticaUrl">Fragrantica URL</label>
            <input
              type="url"
              id="fragranticaUrl"
              name="fragranticaUrl"
              value={formData.fragranticaUrl}
              onChange={handleInputChange}
              className="collection-form-input"
              placeholder="https://www.fragrantica.com/perfume/..."
              required
            />
          </div>

          <OwnershipPicker value={formData.ownership} onChange={(ownership) => setFormData({ ...formData, ownership })} />

          <LongevitySlider value={formData.longevity} onChange={handleLongevityChange} />

          <ProjectionSlider value={formData.projection} onChange={handleProjectionChange} />

          <SeasonsCheckboxes
            value={formData.seasons}
            onChange={handleSeasonsChange}
            showTimeOfDayError={timeOfDayError && !hasTimeOfDay(formData.seasons)}
          />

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
            disabled={loading}
          >
            {loading ? 'Adding Review...' : 'Add Review'}
          </button>
        </form>
      </div>
    </div>
  );
}
