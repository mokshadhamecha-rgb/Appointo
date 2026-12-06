const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ name: 'Appointo API', status: 'running' });
});

// CUSTOMER SIGNUP
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!['customer', 'owner'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        error: 'Password must be at least 8 characters'
      });
    }

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Enter a valid name and email' });
    }

    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [cleanEmail]
    );

    if (existingUser.rows.length) {
      return res.status(409).json({ error: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role
    `, [cleanName, cleanEmail, passwordHash, role]);

    const user = result.rows[0];

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Account created successfully',
      user,
      token
    });

  } catch (error) {
    console.error('Signup error:', error.message);
    res.status(500).json({ error: 'Unable to create account' });
  }
});

// CUSTOMER LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required'
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const result = await pool.query(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = $1`,
      [cleanEmail]
    );

    if (!result.rows.length) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    const user = result.rows[0];
    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      token
    });

  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ error: 'Unable to login' });
  }
});

// AUTHENTICATION MIDDLEWARE
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error: 'Access token required'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      error: 'Invalid or expired token'
    });
  }
}

// VERIFY LOGIN TOKEN
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });

  } catch (error) {
    console.error('Auth verification error:', error.message);
    res.status(500).json({ error: 'Unable to verify user' });
  }
});

// DATABASE HEALTH CHECK
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      status: 'error',
      database: 'disconnected'
    });
  }
});

// GET ALL BUSINESSES

app.get('/api/businesses', async (req, res) => {
  try {
    const q = String(req.query.q || '').toLowerCase();
    const category = String(req.query.category || '').toLowerCase();

    const result = await pool.query(`
      SELECT
        b.id,
        b.name,
        b.category,
        b.location,
        b.description,
        b.rating,
        b.timezone,
        COALESCE(
          json_agg(
            json_build_object(
              'id', s.id,
              'name', s.name,
              'description', s.description,
              'duration', s.duration,
              'price', s.price
            )
          ) FILTER (WHERE s.id IS NOT NULL),
          '[]'
        ) AS services
      FROM businesses b
      LEFT JOIN services s ON s.business_id = b.id
      WHERE
        ($1 = '' OR LOWER(
          b.name || ' ' || b.category || ' ' || b.location || ' ' ||
          b.description || ' ' || COALESCE(s.name, '')
        ) LIKE '%' || $1 || '%')
        AND ($2 = '' OR LOWER(b.category) = $2)
      GROUP BY b.id
      ORDER BY b.id
    `, [q, category]);

    res.json(result.rows);

  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: 'Unable to fetch businesses' });
  }
});

// GET SINGLE BUSINESS

app.get('/api/businesses/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        b.id,
        b.name,
        b.category,
        b.location,
        b.description,
        b.rating,
        b.timezone,
        COALESCE(
          json_agg(
            json_build_object(
              'id', s.id,
              'name', s.name,
              'description', s.description,
              'duration', s.duration,
              'price', s.price
            )
          ) FILTER (WHERE s.id IS NOT NULL),
          '[]'
        ) AS services
      FROM businesses b
      LEFT JOIN services s ON s.business_id = b.id
      WHERE b.id = $1
      GROUP BY b.id
    `, [req.params.id]);

    if (!result.rows.length) {
      return res.status(404).json({
        error: 'Business not found'
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      error: 'Unable to fetch business'
    });
  }
});

// CREATE BUSINESS



app.post('/api/businesses', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'owner') {
      return res.status(403).json({
        error: 'Only business owners can create businesses'
      });
    }

    const {
      name,
      category,
      location,
      description = '',
      rating = 0,
      timezone = 'Asia/Kolkata'
    } = req.body;

    if (!name || !category || !location) {
      return res.status(400).json({
        error: 'Name, category and location are required'
      });
    }

    // Validate the supplied IANA timezone
    try {
      new Intl.DateTimeFormat('en-US', {
        timeZone: timezone
      });
    } catch {
      return res.status(400).json({
        error: 'Invalid business timezone'
      });
    }

    const result = await pool.query(`
      INSERT INTO businesses
      (name, category, location, description, rating, owner_id, timezone)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      String(name).trim(),
      String(category).trim(),
      String(location).trim(),
      String(description).trim(),
      Number(rating) || 0,
      req.user.id,
      timezone
    ]);

    res.status(201).json({
      ...result.rows[0],
      services: []
    });

  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      error: 'Unable to create business'
    });
  }
});


// GET ALL BOOKINGS

app.get('/api/bookings', authenticateToken, async (req, res) => {
  try {
    let result;

    if (req.user.role === 'customer') {
      result = await pool.query(`
        SELECT
          bk.*,
          TO_CHAR(bk.booking_date, 'YYYY-MM-DD') AS booking_date,
          b.name AS business_name,
          s.name AS service_name
        FROM bookings bk
        LEFT JOIN businesses b ON b.id = bk.business_id
        LEFT JOIN services s ON s.id = bk.service_id
        WHERE bk.customer_id = $1
        ORDER BY bk.booking_date DESC, bk.booking_time DESC
      `, [req.user.id]);

    } else if (req.user.role === 'owner') {
      result = await pool.query(`
        SELECT
        bk.*,
        TO_CHAR(bk.booking_date, 'YYYY-MM-DD') AS booking_date,
          b.name AS business_name,
          s.name AS service_name
        FROM bookings bk
        LEFT JOIN businesses b ON b.id = bk.business_id
        LEFT JOIN services s ON s.id = bk.service_id
        WHERE b.owner_id = $1
        ORDER BY bk.booking_date DESC, bk.booking_time DESC
      `, [req.user.id]);

    } else {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    res.json(result.rows);

  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      error: 'Unable to fetch bookings'
    });
  }
});

app.get('/api/businesses/:id/availability', async (req, res) => {
  const { date } = req.query;
  const { id } = req.params;

  if (!date) {
    return res.status(400).json({
      error: 'Booking date is required'
    });
  }

  try {
    const result = await pool.query(`
      SELECT
        bk.booking_time,
        existing_service.duration
      FROM bookings bk
      JOIN services existing_service
        ON existing_service.id = bk.service_id
      WHERE bk.business_id = $1
        AND bk.booking_date = $2
        AND bk.status NOT IN ('cancelled', 'rejected')
    `, [id, date]);

    res.json(result.rows);

  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      error: 'Unable to fetch availability'
    });
  }
});



// CREATE BOOKING


app.post('/api/bookings', authenticateToken, async (req, res) => {
  if (req.user.role !== 'customer') {
    return res.status(403).json({
      error: 'Only customers can create bookings'
    });
  }

  const {
    business_id,
    service_id,
    booking_date,
    booking_time
  } = req.body;

  if (
    !business_id ||
    !service_id ||
    !booking_date ||
    !booking_time
  ) {
    return res.status(400).json({
      error: 'All booking fields are required'
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Prevent simultaneous bookings for the same business
    await client.query(
      'SELECT pg_advisory_xact_lock($1, $2)',
      [92831, Number(business_id)]
    );

    const customerResult = await client.query(
      'SELECT id, name, email FROM users WHERE id = $1 AND role = $2',
      [req.user.id, 'customer']
    );

    if (!customerResult.rows.length) {
      await client.query('ROLLBACK');
      return res.status(401).json({
        error: 'Customer account not found'
      });
    }

    const customer = customerResult.rows[0];

    // Get service duration and business timezone
    const serviceResult = await client.query(`
      SELECT
        s.id,
        s.duration,
        s.business_id,
        b.timezone
      FROM services s
      JOIN businesses b ON b.id = s.business_id
      WHERE s.id = $1
        AND s.business_id = $2
      FOR UPDATE OF s, b
    `, [service_id, business_id]);

    if (!serviceResult.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: 'Business or service not found'
      });
    }

    const service = serviceResult.rows[0];

    // Check overlapping bookings in business-local time
    const conflict = await client.query(`
      SELECT 1
      FROM bookings bk
      JOIN services existing_service
        ON existing_service.id = bk.service_id
      WHERE bk.business_id = $1
        AND bk.booking_date = $2
        AND bk.status NOT IN ('cancelled', 'rejected')
        AND (
          bk.booking_time +
          existing_service.duration * INTERVAL '1 minute'
        ) > $3::time
        AND (
          bk.booking_time <
          ($3::time + $4 * INTERVAL '1 minute')
        )
      LIMIT 1
    `, [
      business_id,
      booking_date,
      booking_time,
      service.duration
    ]);

    if (conflict.rows.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: 'This time overlaps an existing booking'
      });
    }

    // Save both local booking time and exact timezone-aware timestamp
    const inserted = await client.query(`
      INSERT INTO bookings (
        business_id,
        service_id,
        customer_id,
        customer_name,
        customer_email,
        booking_date,
        booking_time,
        booking_start_at,
        booking_timezone,
        status
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        (($6::date + $7::time) AT TIME ZONE $8),
        $8,
        'pending'
      )
      RETURNING *
    `, [
      business_id,
      service_id,
      customer.id,
      customer.name,
      customer.email,
      booking_date,
      booking_time,
      service.timezone
    ]);

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Booking created successfully',
      booking: inserted.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error.message);
    res.status(500).json({
      error: 'Unable to create booking'
    });

  } finally {
    client.release();
  }
});


// UPDATE BOOKING STATUS

app.patch('/api/bookings/:id', authenticateToken, async (req, res) => {
  const { status } = req.body;

  const ownerAllowed = ['confirmed', 'rejected', 'completed', 'cancelled'];

  if (req.user.role === 'owner') {
    if (!ownerAllowed.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status'
      });
    }
  } else if (req.user.role === 'customer') {
    if (status !== 'cancelled') {
      return res.status(403).json({
        error: 'Customers can only cancel their own bookings'
      });
    }
  } else {
    return res.status(403).json({
      error: 'Access denied'
    });
  }

  try {
    let result;

    if (req.user.role === 'owner') {
      result = await pool.query(`
        UPDATE bookings bk
        SET status = $1
        FROM businesses b
        WHERE bk.id = $2
          AND bk.business_id = b.id
          AND b.owner_id = $3
        RETURNING bk.*
      `, [status, req.params.id, req.user.id]);

    } else {
      result = await pool.query(`
        UPDATE bookings
        SET status = $1
        WHERE id = $2
          AND customer_id = $3
        RETURNING *
      `, [status, req.params.id, req.user.id]);
    }

    if (!result.rows.length) {
      return res.status(404).json({
        error: 'Booking not found or access denied'
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      error: 'Unable to update booking'
    });
  }
});



// START SERVER
app.listen(PORT, () => {
  console.log(`Appointo API running on port ${PORT}`);
});