import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcrypt';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'food_delivery',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function updatePasswords() {
  const client = await pool.connect();
  
  try {
    console.log('🔐 Updating passwords for test users...');
    
    const users = [
      { id: 1, email: 'admin@foodplatform.com', password: 'password123' },
      { id: 2, email: 'test1@test.com', password: 'password123' },
      { id: 3, email: 'test2@test.com', password: 'password123' },
    ];
    
    for (const user of users) {
      const hash = await bcrypt.hash(user.password, 10);
      
      await client.query(`
        UPDATE food_delivery.users
        SET password_hash = $1
        WHERE id = $2
      `, [hash, user.id]);
      
      console.log(`✅ Updated password for user: ${user.email}`);
    }
    
    console.log('🎉 All passwords updated successfully!');
    
  } catch (error) {
    console.error('❌ Error updating passwords:', error);
    throw error;
  } finally {
    client.release();
  }
}

updatePasswords()
  .then(() => {
    console.log('✅ Update completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Update failed:', error);
    process.exit(1);
  });




