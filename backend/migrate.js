require('dotenv').config();

const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function migrate() {
 const filePath = path.join(__dirname, 'data', 'store.json');
  const store = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const business of store.businesses) {
      await client.query(
        `INSERT INTO businesses
         (id, name, category, location, description, rating)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          business.id,
          business.name,
          business.category,
          business.location,
          business.description || '',
          business.rating || 0
        ]
      );

      for (const service of business.services || []) {
        await client.query(
          `INSERT INTO services
           (id, business_id, name, description, duration, price)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            service.id,
            business.id,
            service.name,
            service.description || '',
            service.duration,
            service.price
          ]
        );
      }
    }

    for (const booking of store.bookings || []) {
      await client.query(
        `INSERT INTO bookings
         (id, business_id, service_id, customer_name, customer_email,
          booking_date, booking_time, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          booking.id,
          booking.businessId,
          booking.serviceId,
          booking.customerName,
          booking.customerEmail,
          booking.date,
          booking.time,
          booking.status || 'confirmed'
        ]
      );
    }

    await client.query(`
      SELECT setval(
        'businesses_id_seq',
        COALESCE((SELECT MAX(id) FROM businesses), 1)
      )
    `);

    await client.query(`
      SELECT setval(
        'services_id_seq',
        COALESCE((SELECT MAX(id) FROM services), 1)
      )
    `);

    await client.query(`
      SELECT setval(
        'bookings_id_seq',
        COALESCE((SELECT MAX(id) FROM bookings), 1)
      )
    `);

    await client.query('COMMIT');

    console.log('Migration successful!');
    console.log('Businesses:', store.businesses.length);
    console.log(
      'Services:',
      store.businesses.reduce(
        (total, business) => total + (business.services || []).length,
        0
      )
    );
    console.log('Bookings:', (store.bookings || []).length);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});