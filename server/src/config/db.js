import pg from "pg";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import path from "path";
import { logError } from "../utils/logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envFile =
  process.env.NODE_ENV === "production" ? ".env.prod" : ".env";
 
dotenv.config({
  path: path.resolve(__dirname, "../../", envFile),
});

const { Pool } = pg;
const requiredEnvVars = [
  "DATABASE_URL",
  "DB_HOST",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
];
const missingEnvVars = requiredEnvVars.filter((v) => !process.env[v]);

if (missingEnvVars.length > 0) {
  logError(`Missing environment variables: ${missingEnvVars.join(", ")}`);
  logError("Please check your .env file configuration");
}

const hasDiscreteConfig =
  process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME;

const poolConfig = hasDiscreteConfig
  ? {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || "5432"),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  }
  : {
    connectionString: process.env.DATABASE_URL.replace(
      "{PASSWORD}",
      process.env.DB_PASSWORD,
    ),
  };

const pool = new Pool({
  ...poolConfig,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // Increased from 2000ms to 10000ms (10 seconds)
  query_timeout: 60000, // Added: 60 seconds query timeout
  statement_timeout: 60000, // Added: 60 seconds statement timeout
});

pool.on("error", (err) => {
  logError("PostgreSQL pool error", err);
});

export default pool;
