/**
 * Creates the local MySQL database + app user (XAMPP root, empty password by default).
 */
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(root, ".env") });

const DB_NAME = process.env.DB_NAME || "bharati_advance";
const DB_USER = process.env.DB_USER || "admin@bharatidefence";
const DB_PASSWORD = process.env.DB_PASSWORD || "Bharati@50";
const ROOT_USER = process.env.MYSQL_ROOT_USER || "root";
const ROOT_PASSWORD = process.env.MYSQL_ROOT_PASSWORD || "";

function sqlIdent(value) {
  return String(value).replace(/'/g, "''");
}

async function main() {
  const rootConn = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: ROOT_USER,
    password: ROOT_PASSWORD,
    multipleStatements: true,
  });

  await rootConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`
     CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );

  const user = sqlIdent(DB_USER);
  const pass = sqlIdent(DB_PASSWORD);

  // Drop + recreate so local password always matches .env
  await rootConn.query(`DROP USER IF EXISTS '${user}'@'localhost'`);
  await rootConn.query(`CREATE USER '${user}'@'localhost' IDENTIFIED BY '${pass}'`);
  await rootConn.query(`GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${user}'@'localhost'`);
  await rootConn.query("FLUSH PRIVILEGES");
  await rootConn.end();

  console.log(`Database \`${DB_NAME}\` ready.`);
  console.log(`User '${DB_USER}'@localhost granted.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
