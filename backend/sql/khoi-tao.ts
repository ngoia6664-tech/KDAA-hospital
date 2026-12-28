// Tạo bảng và nạp dữ liệu mẫu. Thêm --xoa để xóa sạch rồi tạo lại (chỉ cho CSDL trên máy mình).
import { copyFileSync, mkdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { Client } from 'pg';

export async function khoiTao(url: string, xoa: boolean) {
  if (xoa && !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
    throw new Error('Chỉ được xóa CSDL trên localhost');
  }
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN');
    if (xoa) await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
    await client.query(readFileSync(join(__dirname, 'schema.sql'), 'utf8'));
    await client.query(readFileSync(join(__dirname, 'seed.sql'), 'utf8'));
    await client.query('COMMIT');
    // ảnh chứng chỉ của bác sĩ chờ duyệt trong seed.sql
    const uploads = join(__dirname, '../uploads');
    mkdirSync(uploads, { recursive: true });
    copyFileSync(join(__dirname, 'chung-chi-mau.png'), join(uploads, 'chung-chi-mau.png'));
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  try { process.loadEnvFile(); } catch { /* không có .env thì dùng biến môi trường sẵn có */ }
  khoiTao(process.env.DATABASE_URL!, process.argv.includes('--xoa'))
    .then(() => console.log('Đã tạo CSDL và dữ liệu mẫu'))
    .catch((loi) => { console.error(loi.message); process.exit(1); });
}
