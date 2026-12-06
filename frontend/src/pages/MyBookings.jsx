
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.bookings()
      .then((data) => setBookings(data))
      .catch((error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (date) => {
    if (!date) return 'Date unavailable';

    const datePart = String(date).split('T')[0];
    const [year, month, day] = datePart.split('-');

    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    ).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const cancelBooking = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this booking?'
    );

    if (!confirmed) return;

    try {
      await api.updateBooking(id, 'cancelled');

      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === id
            ? { ...booking, status: 'cancelled' }
            : booking
        )
      );

      setMessage('Booking cancelled successfully.');
    } catch (error) {
      setMessage('Unable to cancel booking. Please try again.');
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">YOUR APPOINTMENTS</span>
          <h1>My Bookings</h1>
          <p>Your recent Appointo appointments are shown here.</p>
        </div>

        {message && <p className="booking-message">{message}</p>}

        {loading ? (
          <div className="empty">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="empty">
            No bookings yet.{' '}
            <Link to="/explore">Explore businesses →</Link>
          </div>
        ) : (
          <div className="booking-table">
            {bookings.map((booking) => (
              <div className="booking-row" key={booking.id}>
                <div className="booking-business-info">
                  <strong>{booking.business_name}</strong>
                  <span>{booking.service_name}</span>
                </div>

                <div className="booking-date-info">
                  <strong>{formatDate(booking.booking_date)}</strong>
                  <span>
                    {booking.booking_time?.slice(0, 5) || 'Time unavailable'}
                  </span>
                  <small>
                    {booking.booking_timezone || 'Asia/Kolkata'}
                  </small>
                </div>

                <span className={`status ${booking.status}`}>
                  {booking.status}
                </span>

                {(booking.status === 'pending' ||
                  booking.status === 'confirmed') && (
                  <button
                    className="btn btn-secondary booking-cancel-btn"
                    onClick={() => cancelBooking(booking.id)}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
