// Tạo CSDL test nếu chưa có rồi nạp lại dữ liệu mẫu.
import { Client } from 'pg';
import { khoiTao } from '../sql/khoi-tao';

export default async function () {
  const url = process.env.TEST_DATABASE_URL ?? 'postgres://khamnha:khamnha@localhost:5433/khamnha_test';
  const goc = new URL(url);
  const ten = goc.pathname.slice(1);
  if (!/^\w+_test$/.test(ten)) throw new Error('Tên CSDL test phải kết thúc bằng _test');
  goc.pathname = '/postgres';
  const client = new Client({ connectionString: goc.href });
  await client.connect();
  const co = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [ten]);
  if (!co.rowCount) await client.query(`CREATE DATABASE ${ten}`);
  await client.end();
  await khoiTao(url, true);
}
