import { Migration } from "@medusajs/framework/mikro-orm/migrations"

/**
 * Tabla nueva del módulo de calificaciones. `product_id` y `customer_id` son
 * ids de otros módulos y no declaran FK. El único parcial por producto y
 * cliente solo aplica a filas activas, de modo que un borrado lógico no impide
 * volver a calificar.
 */
export class Migration20261223120000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "jovy_product_rating" ("id" text not null, "product_id" text not null, "customer_id" text not null, "rating" integer not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "jovy_product_rating_pkey" primary key ("id"), constraint "jovy_product_rating_rating_check" check ("rating" between 1 and 5));`,
    )
    this.addSql(
      `create unique index if not exists "IDX_jovy_product_rating_product_customer_unique" on "jovy_product_rating" ("product_id", "customer_id") where deleted_at is null;`,
    )
    this.addSql(
      `create index if not exists "IDX_jovy_product_rating_product" on "jovy_product_rating" ("product_id") where deleted_at is null;`,
    )
    this.addSql(
      `create index if not exists "IDX_jovy_product_rating_customer" on "jovy_product_rating" ("customer_id");`,
    )
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "jovy_product_rating" cascade;`)
  }
}
