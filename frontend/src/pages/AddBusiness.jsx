
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

const timezones = [
  { label: 'India (Kolkata)', value: 'Asia/Kolkata' },
  { label: 'USA - New York', value: 'America/New_York' },
  { label: 'USA - Chicago', value: 'America/Chicago' },
  { label: 'USA - Denver', value: 'America/Denver' },
  { label: 'USA - Los Angeles', value: 'America/Los_Angeles' },
  { label: 'Canada - Toronto', value: 'America/Toronto' },
  { label: 'Canada - Vancouver', value: 'America/Vancouver' },
  { label: 'Canada - Winnipeg', value: 'America/Winnipeg' },
  { label: 'UK - London', value: 'Europe/London' },
  { label: 'Australia - Sydney', value: 'Australia/Sydney' },
  { label: 'Australia - Melbourne', value: 'Australia/Melbourne' },
  { label: 'Australia - Perth', value: 'Australia/Perth' },
  { label: 'Australia - Brisbane', value: 'Australia/Brisbane' }
];

export default function AddBusiness() {
  const nav = useNavigate();

  const [form, setForm] = useState({
    name: '',
    category: 'Beauty & Salon',
    location: '',
    description: '',
    timezone: 'Asia/Kolkata'
  });

  const [service, setService] = useState({
    name: '',
    price: '',
    duration: '30'
  });

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    const hasServiceName = service.name.trim() !== '';
    const hasServicePrice = service.price !== '';

    if (hasServiceName && (!hasServicePrice || Number(service.price) <= 0)) {
      setError('Please enter a valid price for your first service.');
      return;
    }

    if (!hasServiceName && hasServicePrice) {
      setError('Please enter a service name or clear the price.');
      return;
    }

    setSaving(true);

    try {
      const b = await api.createBusiness({
        ...form,
        name: form.name.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        rating: 0
      });

      if (hasServiceName) {
        await api.createService(b.id, {
          name: service.name.trim(),
          price: Number(service.price),
          duration: Number(service.duration)
        });
      }

      nav(`/business/${b.id}`);
    } catch (err) {
      setError(err.message || 'Unable to create business. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="section">
      <div className="container narrow">
        <div className="page-heading">
          <span className="eyebrow">GROW WITH APPOINTO</span>
          <h1>List your business</h1>
          <p>Make your services bookable online.</p>
        </div>

        <form onSubmit={submit} className="form-card">
          <label>
            Business name
            <input
              name="name"
              value={form.name}
              onChange={change}
              required
              placeholder="Your business name"
            />
          </label>

          <label>
            Category
            <select
              name="category"
              value={form.category}
              onChange={change}
            >
              <option>Beauty & Salon</option>
              <option>Fitness</option>
              <option>Education</option>
              <option>Healthcare</option>
              <option>Home Services</option>
              <option>Consulting</option>
              <option>Other</option>
            </select>
          </label>

          <label>
            Location
            <input
              name="location"
              value={form.location}
              onChange={change}
              required
              placeholder="City, State, Country"
            />
          </label>

          <label>
            Business Timezone
            <select
              name="timezone"
              value={form.timezone}
              onChange={change}
              required
            >
              {timezones.map((zone) => (
                <option key={zone.value} value={zone.value}>
                  {zone.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              rows="4"
              placeholder="Tell customers what you offer"
            />
          </label>

          <div className="form-divider">
            <h3>First service</h3>
            <p className="muted">
              You can add more services from the Owner Dashboard.
            </p>
          </div>

          <label>
            Service name
            <input
              value={service.name}
              onChange={(e) =>
                setService({
                  ...service,
                  name: e.target.value
                })
              }
              placeholder="e.g. Consultation"
            />
          </label>

          <div className="two-col">
            <label>
              Price
              <input
                type="number"
                min="0"
                value={service.price}
                onChange={(e) =>
                  setService({
                    ...service,
                    price: e.target.value
                  })
                }
                placeholder="500"
              />
            </label>

            <label>
              Duration
              <select
                value={service.duration}
                onChange={(e) =>
                  setService({
                    ...service,
                    duration: e.target.value
                  })
                }
              >
                <option value="30">30</option>
                <option value="45">45</option>
                <option value="60">60</option>
                <option value="90">90</option>
              </select>
            </label>
          </div>

          {error && (
            <div className="alert error">{error}</div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-large full"
            disabled={saving}
          >
            {saving ? 'Creating Business...' : 'Create Business'}
          </button>
        </form>
      </div>
    </section>
  );
}
