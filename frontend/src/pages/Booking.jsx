
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

function formatDate(date) {

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
function formatDateInTimezone(timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());

    const get = (type) =>
      parts.find((part) => part.type === type).value;

    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch {
    return formatDate(new Date());
  }
}
function makeSlots(duration) {
  const slots = [];

  for (let minutes = 9 * 60; minutes + duration <= 17 * 60; minutes += 30) {
    const h = String(Math.floor(minutes / 60)).padStart(2, '0');
    const m = String(minutes % 60).padStart(2, '0');
    slots.push(`${h}:${m}`);
  }

  return slots;
}

function toMinutes(time) {
  const [hours, minutes] = time.slice(0, 5).split(':').map(Number);
  return hours * 60 + minutes;
}

export default function Booking() {
  const { businessId, serviceId } = useParams();
  const navigate = useNavigate();

  const [business, setBusiness] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [date, setDate] = useState(formatDate(new Date()));
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    useEffect(() => {
  if (business?.timezone) {
    setDate(formatDateInTimezone(business.timezone));
  }
}, [business?.timezone]);
    let active = true;

    api.business(businessId)
      .then((result) => {
        if (active) setBusiness(result);
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [businessId]);

  useEffect(() => {
    let active = true;

    setAvailabilityLoading(true);
    setTime('');

    api.availability(businessId, date)
      .then((result) => {
        if (active) setAvailability(result);
      })
      .catch((error) => {
        if (active) {
          setAvailability([]);
          setMessage(error.message);
        }
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [businessId, date]);

  const todayInBusinessTimezone = business?.timezone
  ? formatDateInTimezone(business.timezone)
  :min={todayInBusinessTimezone}
  const service = business?.services?.find(
    (s) => String(s.id) === String(serviceId)
  );

  const slots = useMemo(
    () => service ? makeSlots(Number(service.duration)) : [],
    [service]
  );

  const bookedSlots = useMemo(() => {
    const duration = Number(service?.duration || 0);

    return new Set(
      slots.filter((slot) => {
        const slotStart = toMinutes(slot);
        const slotEnd = slotStart + duration;

        return availability.some((booking) => {
          const bookedStart = toMinutes(booking.booking_time);
          const bookedEnd = bookedStart + Number(booking.duration);

          return slotStart < bookedEnd && slotEnd > bookedStart;
        });
      })
    );
  }, [availability, slots, service]);

  const submit = async (e) => {
    e.preventDefault();

    if (!time || !name || !email) {
      setMessage('Please fill all fields and select a time.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      console.log('Selected date being sent:', date);
      const result = await api.createBooking({
        business_id: Number(businessId),
        service_id: Number(serviceId),
        customer_name: name,
        customer_email: email,
        booking_date: date,
        booking_time: time,
      });

      localStorage.setItem(
        'appointo_last_booking',
        JSON.stringify(result.booking)
      );

      navigate('/bookings?success=1');
    } catch (error) {
      setMessage(error.message);
      if (error.message.includes('overlaps')) {
        const updated = await api.availability(businessId, date);
        setAvailability(updated);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="section">
        <div className="container empty">Loading booking...</div>
      </section>
    );
  }

  if (!business || !service) {
    return (
      <section className="section">
        <div className="container empty">
          {message || 'Business or service not found.'}
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container narrow">
        <Link to={`/business/${businessId}`} className="back-link">
          ← Back to {business.name}
        </Link>

        <div className="booking-layout">
          <div>
            <span className="eyebrow">BOOK APPOINTMENT</span>
            <h1>{service.name}</h1>

            <p className="muted">
              {business.name} · {service.duration} minutes · ₹
              {Number(service.price).toLocaleString('en-IN')}
            </p>
            <p className="muted">
  All booking times are in {business.timezone || 'Asia/Kolkata'} timezone.
</p>

            <form onSubmit={submit} className="form-card">
              <label>
                Your name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </label>

              <label>
                Date
                <input
                  type="date"
                  min={formatDate(new Date())}
                  value={date}
                  onChange={(e) => {
                console.log('Date selected in input:', e.target.value);
                setDate(e.target.value);
                }}
                  required
                />
              </label>

              <div>
                <label>Choose a time</label>

                {availabilityLoading ? (
                  <p className="muted">Checking available times...</p>
                ) : (
                  <div className="slot-grid">
                    {slots.map((slot) => {
                      const isBooked = bookedSlots.has(slot);

                      return (
                        <button
                          type="button"
                          disabled={isBooked}
                          className={time === slot ? 'slot selected' : 'slot'}
                          onClick={() => setTime(slot)}
                          key={slot}
                        >
                          {slot}
                          {isBooked && <small>Booked</small>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {message && <div className="alert error">{message}</div>}

              <button
                disabled={saving || availabilityLoading || !time}
                className="btn btn-primary btn-large full"
              >
                {saving ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </form>
          </div>

          <aside className="summary-card">
            <span className="eyebrow">BOOKING SUMMARY</span>
            <h3>{business.name}</h3>
            <p>{service.name}</p>

            <div className="summary-row">
              <span>Date</span>
              <strong>{date}</strong>
            </div>

            <div className="summary-row">
              <span>Time</span>
              <strong>{time || 'Not selected'}</strong>
            </div>

            <div className="summary-row">
              <span>Duration</span>
              <strong>{service.duration} min</strong>
            </div>

            <div className="summary-total">
              <span>Total</span>
              <strong>
                ₹{Number(service.price).toLocaleString('en-IN')}
              </strong>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
