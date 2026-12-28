// Kết nối PostgreSQL và hàm chạy giao tác.
import { Pool, PoolClient, types } from 'pg';
import { config } from './config';

types.setTypeParser(1082, (v) => v); // date: giữ chuỗi YYYY-MM-DD
types.setTypeParser(1700, Number); // numeric: đổi thành số

// Giữ sẵn kết nối 5 phút: mở kết nối mới tới Neon tốn thời gian hơn nhiều so với chạy câu lệnh.
export const pool = new Pool({ connectionString: config.databaseUrl, idleTimeoutMillis: 300_000, keepAlive: true });
pool.on('error', (loi) => console.error('Lỗi kết nối CSDL:', loi.message));

export type Db = Pool | PoolClient;

export async function giaoTac<T>(viec: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ketQua = await viec(client);
    await client.query('COMMIT');
    return ketQua;
  } catch (loi) {
    await client.query('ROLLBACK');
    throw loi;
  } finally {
    client.release();
  }
}
