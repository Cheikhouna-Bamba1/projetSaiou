import "server-only";
import { env } from "@/env";
import { connect } from "./connect";

// Connexion de l'application : rôle app_rw (lecture/écriture, sans DDL).
export const { db } = connect(env.DATABASE_URL);
export type { Db } from "./connect";
