// Đọc biến môi trường, thiếu biến bắt buộc thì dừng ngay.
try { process.loadEnvFile(); } catch { /* không có .env thì dùng biến môi trường sẵn có */ }

function batBuoc(ten: string): string {
  const giaTri = process.env[ten];
  if (!giaTri) throw new Error(`Thiếu biến môi trường ${ten}`);
  return giaTri;
}

export const config = {
  databaseUrl: batBuoc('DATABASE_URL'),
  jwtSecret: batBuoc('JWT_SECRET'),
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5201',
  port: Number(process.env.PORT ?? 4001),
  thuMucUpload: 'uploads',
};
