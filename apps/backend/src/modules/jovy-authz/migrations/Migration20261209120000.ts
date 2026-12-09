import { Migration } from "@medusajs/framework/mikro-orm/migrations"

/**
 * Añade `role_restore` a la auditoría: restaurar la plantilla de un rol del
 * sistema es una acción administrativa distinta de editar políticas.
 */
export class Migration20261209120000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'alter table "jovy_authz_audit_log" drop constraint if exists "jovy_authz_audit_log_action_check";',
    )
    this.addSql(
      `alter table "jovy_authz_audit_log" add constraint "jovy_authz_audit_log_action_check" check ("action" in ('role_create', 'role_update', 'role_delete', 'role_restore', 'policies_replace', 'user_access_replace', 'bootstrap'));`,
    )
  }

  override async down(): Promise<void> {
    this.addSql(
      `update "jovy_authz_audit_log" set "action" = 'policies_replace' where "action" = 'role_restore';`,
    )
    this.addSql(
      'alter table "jovy_authz_audit_log" drop constraint if exists "jovy_authz_audit_log_action_check";',
    )
    this.addSql(
      `alter table "jovy_authz_audit_log" add constraint "jovy_authz_audit_log_action_check" check ("action" in ('role_create', 'role_update', 'role_delete', 'policies_replace', 'user_access_replace', 'bootstrap'));`,
    )
  }
}
