import pg from "pg";
import { createApp } from "./app.js";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
createApp(pool).listen(3000, () => console.log("API on http://localhost:3000"));
