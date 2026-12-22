-- Journal d'audit en ajout seul (#397) : aucune modification ni suppression, même par
-- l'application. Seul le propriétaire (app_migrator) peut désactiver les triggers.
CREATE FUNCTION audit_log_ajout_seul() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log est en ajout seul (% refusé)', TG_OP;
END;
$$;--> statement-breakpoint
CREATE TRIGGER audit_log_ajout_seul_lignes
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_log_ajout_seul();--> statement-breakpoint
CREATE TRIGGER audit_log_ajout_seul_truncate
  BEFORE TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION audit_log_ajout_seul();--> statement-breakpoint
-- Chaînage imposé à l'insertion, même pour un INSERT direct : id tiré de la séquence
-- (pas d'OVERRIDING SYSTEM VALUE) et prev_hash = empreinte de la dernière ligne,
-- sous le verrou d'audit() (397001). L'empreinte elle-même est vérifiée par audit:verify.
CREATE FUNCTION audit_log_chainage() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  dernier text;
BEGIN
  PERFORM pg_advisory_xact_lock(397001);
  NEW.id := nextval(pg_get_serial_sequence('public.audit_log', 'id'));
  SELECT hash INTO dernier FROM public.audit_log ORDER BY id DESC LIMIT 1;
  IF NEW.hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'audit_log : hash mal formé';
  END IF;
  IF NEW.prev_hash IS DISTINCT FROM coalesce(dernier, repeat('0', 64)) THEN
    RAISE EXCEPTION 'audit_log : prev_hash ne suit pas la dernière ligne';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER audit_log_chainage
  BEFORE INSERT ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_log_chainage();--> statement-breakpoint
-- app_rw : lecture et ajout seulement (les droits par défaut donnaient UPDATE/DELETE).
REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM app_rw;
