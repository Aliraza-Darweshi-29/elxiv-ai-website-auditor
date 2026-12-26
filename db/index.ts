import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

// Created on demand so that build and tests work without DATABASE_URL.
export function getDb() {
  return drizzle(neon(process.env.DATABASE_URL!), { schema });
}
