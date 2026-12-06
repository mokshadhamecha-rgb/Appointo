
import { useEffect, useState } from 'react';
import { api } from '../api';

function formatDate(date) {
  if (!date) return 'Date unavailable';

  const [year, month, day] = String(date).split('T')[0].split('-');

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  ).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function Dashboard() {
  const [bookings, setBookings] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [selected, setSelected] = useState('all');
  const [serviceName, setServiceName] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('30');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.bookings(), api.businesses()])
      .then(([bs, b]) => {
        setBookings(bs);
        setBusinesses(b);
      })
      .catch((error) => setMessage(error.message));
  }, []);

  const shown =
    selected === 'all'
      ? bookings
      : bookings.filter(
          (b) => String(b.business_id) === selected
        );

  const update = async (id, status) => {
    try {
      const data = await api.updateBooking(id, status);

      setBookings((prev) =>
        prev.map((b) =>
          b.id === id ? { ...b, status: data.status } : b
        )
      );

      setMessage(`Booking ${status} successfully.`);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const addService = async (e) => {
    e.preventDefault();

    if (
      selected === 'all' ||
      !serviceName.trim() ||
      !price ||
      Number(price) <= 0
    ) {
      setMessage('Please select a business and enter valid service details.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const business = await api.createService(Number(selected), {
        name: serviceName.trim(),
        price: Number(price),
        duration: Number(duration),
      });

      setBusinesses((prev) =>
        prev.map((x) => (x.id === business.id ? business : x))
      );

      setMessage('Service added successfully.');
      setServiceName('');
      setPrice('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">BUSINESS TOOLS</span>
          <h1>Owner Dashboard</h1>
          <p>Manage appointments and services for a business.</p>
        </div>

        <div className="dashboard-controls">
          <label>
            Filter appointments by business
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="all">All businesses</option>
              {businesses.map((b) => (
                <option value={b.id} key={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {message && (
          <div className="dashboard-message" role="status">
            {message}
          </div>
        )}

        <div className="dashboard-grid">
          <div className="panel">
            <div className="panel-head">
              <h2>Appointments</h2>
              <span>{shown.length}</span>
            </div>

            {shown.length === 0 ? (
              <div className="empty">No appointments.</div>
            ) : (
              shown.map((b) => (
                <div className="dashboard-booking" key={b.id}>
                  <div className="dashboard-customer">
                    <strong>{b.customer_name}</strong>
                    <span>{b.business_name} · {b.service_name}</span>
                  </div>

                  <div className="dashboard-date">
                    <strong>{formatDate(b.booking_date)}</strong>
                    <span>
                      {b.booking_time?.slice(0, 5) || 'Time unavailable'}
                    </span>
                    <small>{b.booking_timezone || 'Asia/Kolkata'}</small>
                  </div>

                  <div className="dashboard-status-actions">
                    <strong>Status: {b.status}</strong>

                    {b.status === 'pending' && (
                      <div className="booking-actions">
                        <button
                          className="btn btn-primary"
                          onClick={() => update(b.id, 'confirmed')}
                        >
                          Accept
                        </button>

                        <button
                          className="btn"
                          onClick={() => update(b.id, 'rejected')}
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {b.status === 'confirmed' && (
                      <button
                        className="btn btn-primary"
                        onClick={() => update(b.id, 'completed')}
                      >
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Add Service</h2>
            </div>

            <form onSubmit={addService} className="mini-form">
              <label>
                Business
                <select
                  value={selected === 'all' ? '' : selected}
                  onChange={(e) => setSelected(e.target.value)}
                  required
                >
                  <option value="">Select business</option>
                  {businesses.map((b) => (
                    <option value={b.id} key={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Service name
                <input
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  placeholder="e.g. Consultation"
                  required
                />
              </label>

              <div className="two-col">
                <label>
                  Price
                  <input
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="500"
                    required
                  />
                </label>

                <label>
                  Minutes
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  >
                    <option value="30">30</option>
                    <option value="45">45</option>
                    <option value="60">60</option>
                    <option value="90">90</option>
                  </select>
                </label>
              </div>

              <button
                className="btn btn-primary"
                type="submit"
                disabled={saving}
              >
                {saving ? 'Adding...' : 'Add Service'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
