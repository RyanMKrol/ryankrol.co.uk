import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import CoverImageField from '../../../components/CoverImageField';
import HiddenUsername from '../../../components/HiddenUsername';

export default function EditVinylRecord() {
  const router = useRouter();
  const { id } = router.query;

  const [formData, setFormData] = useState({
    title: '',
    artist: '',
    thumbnail: '',
    password: ''
  });
  const [originalData, setOriginalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  useEffect(() => {
    if (!id) return;

    async function fetchVinylRecord() {
      try {
        const response = await fetch('/api/vinyl');
        if (!response.ok) throw new Error('Failed to fetch vinyl collection');
        const vinyl = await response.json();

        const decodedId = decodeURIComponent(id);
        const record = vinyl.find(v => v.id === decodedId);

        if (!record) {
          throw new Error('Vinyl record not found');
        }

        setOriginalData(record);
        setFormData({
          title: record.title || '',
          artist: record.artist || '',
          thumbnail: record.thumbnail || '',
          password: ''
        });
      } catch (err) {
        setMessage('Error loading vinyl record');
        setMessageType('error');
      } finally {
        setLoading(false);
      }
    }

    fetchVinylRecord();
  }, [id]);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch('/api/vinyl/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          originalId: originalData.id
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage('Vinyl record updated successfully!');
        setMessageType('success');
        setTimeout(() => {
          router.push('/vinyl/edit');
        }, 2000);
      } else {
        setMessage(result.message || 'Error updating vinyl record');
        setMessageType('error');
      }
    } catch (error) {
      setMessage('Error updating vinyl record');
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="review-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading vinyl record...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="review-container">
      <h1 className="page-title">edit vinyl record</h1>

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
            <label className="collection-form-label" htmlFor="artist">Artist</label>
            <input
              type="text"
              id="artist"
              name="artist"
              value={formData.artist}
              onChange={handleInputChange}
              className="collection-form-input"
              required
            />
          </div>

          <CoverImageField
            value={formData.thumbnail}
            onChange={handleInputChange}
            alt={formData.title}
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

          <div className="collection-form-actions">
            <button
              type="submit"
              className="collection-form-button"
              disabled={saving}
            >
              {saving ? 'Updating Record...' : 'Update Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
