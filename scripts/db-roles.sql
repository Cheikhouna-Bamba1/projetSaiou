-- Rôles PostgreSQL de Dakar Dress. À exécuter UNE fois par base, en superuser, avec psql :
--   psql "<url superuser>" -v ON_ERROR_STOP=1 \
--     -v migrator_password=... -v rw_password=... -f scripts/db-roles.sql
-- Rejouable : crée les rôles s'ils manquent, puis (re)fixe mots de passe et droits.
--   app_migrator : propriétaire du schéma, applique les migrations (DDL).
--   app_rw       : rôle de l'application, SELECT/INSERT/UPDATE/DELETE, aucun DDL.

SELECT 'CREATE ROLE app_migrator'
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_migrator') \gexec
SELECT 'CREATE ROLE app_rw'
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_rw') \gexec

ALTER ROLE app_migrator WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'migrator_password';
ALTER ROLE app_rw WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'rw_password';

GRANT CONNECT, CREATE ON DATABASE :"DBNAME" TO app_migrator;
GRANT CONNECT ON DATABASE :"DBNAME" TO app_rw;
-- Aucune table temporaire pour les rôles sans droit explicite (pas de DDL côté app).
REVOKE TEMP ON DATABASE :"DBNAME" FROM PUBLIC;

ALTER SCHEMA public OWNER TO app_migrator;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO app_rw;

-- Tout objet créé par app_migrator (y compris après db:reset) est ouvert à app_rw.
ALTER DEFAULT PRIVILEGES FOR ROLE app_migrator
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE app_migrator
  GRANT USAGE, SELECT ON SEQUENCES TO app_rw;

-- Objets déjà présents (base migrée avant ce script, ou par un autre rôle).
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_rw;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_rw;

-- Journal d'audit en ajout seul (#397) : la ligne précédente ne doit pas lui rendre
-- UPDATE/DELETE quand ce script est rejoué sur une base déjà migrée.
SELECT 'REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM app_rw'
WHERE to_regclass('public.audit_log') IS NOT NULL \gexec
