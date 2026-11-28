import { Migration } from "@medusajs/framework/mikro-orm/migrations"

/**
 * Reposición interna: suscripción mínima y ampliación de avisos.
 * No toca productos, inventario ni pedidos.
 */
export class Migration20261128120000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table "jovy_restock_subscription" ("id" text primary key, "customer_id" text not null, "variant_id" text not null, "sales_channel_id" text null, "status" text not null default 'pending' check ("status" in ('pending', 'notified', 'canceled')), "notified_at" timestamptz null, "episode_key" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null);`)
    this.addSql(`create index "IDX_jovy_restock_customer" on "jovy_restock_subscription" ("customer_id", "created_at") where "deleted_at" is null;`)
    this.addSql(`create index "IDX_jovy_restock_status" on "jovy_restock_subscription" ("status", "variant_id") where "deleted_at" is null;`)
    this.addSql(`create unique index "IDX_jovy_restock_pending" on "jovy_restock_subscription" ("customer_id", "variant_id") where "status" = 'pending' and "deleted_at" is null;`)

    this.addSql(`alter table "jovy_customer_notice" add column "variant_id" text null, add column "product_title" text null, add column "variant_title" text null, add column "product_handle" text null;`)
    this.addSql(`alter table "jovy_customer_notice" alter column "order_id" drop not null;`)
    this.addSql(`alter table "jovy_customer_notice" drop constraint if exists "jovy_customer_notice_kind_check";`)
    this.addSql(`alter table "jovy_customer_notice" add constraint "jovy_customer_notice_kind_check" check ("kind" in ('order_placed', 'order_canceled', 'restock_available'));`)
  }

  override async down(): Promise<void> {
    this.addSql(`delete from "jovy_customer_notice" where "kind" = 'restock_available';`)
    this.addSql(`alter table "jovy_customer_notice" drop constraint if exists "jovy_customer_notice_kind_check";`)
    this.addSql(`alter table "jovy_customer_notice" add constraint "jovy_customer_notice_kind_check" check ("kind" in ('order_placed', 'order_canceled'));`)
    this.addSql(`alter table "jovy_customer_notice" alter column "order_id" set not null;`)
    this.addSql(`alter table "jovy_customer_notice" drop column "variant_id", drop column "product_title", drop column "variant_title", drop column "product_handle";`)
    this.addSql(`drop table "jovy_restock_subscription";`)
  }
}
