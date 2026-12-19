import { describe, test } from 'vitest';
import { customType as mysqlCustomType, int, mysqlTable } from '~/mysql-core/index.ts';
import { drizzle as mysqlDrizzle } from '~/mysql-proxy/index.ts';
import { customType, integer, pgTable } from '~/pg-core/index.ts';
import { drizzle as pgDrizzle } from '~/pg-proxy/index.ts';
import { sql } from '~/sql/sql.ts';
import { customType as sqliteCustomType, integer as sqliteInteger, sqliteTable } from '~/sqlite-core/index.ts';
import { drizzle as sqliteDrizzle } from '~/sqlite-proxy/index.ts';

const point = customType<{ data: string; driverData: string }>({
	dataType: () => 'geometry(Point,4326)',
	selectFromDb: (column) => sql`ST_AsText(${column})`,
});
const places = pgTable('places', { id: integer('id'), location: point('location') });
const pgDb = pgDrizzle(async () => ({ rows: [] }));

const mysqlPoint = mysqlCustomType<{ data: string; driverData: string }>({
	dataType: () => 'point',
	selectFromDb: (column) => sql`ST_AsText(${column})`,
});
const mysqlPlaces = mysqlTable('places', { id: int('id'), location: mysqlPoint('location') });
const mysqlDb = mysqlDrizzle(async () => ({ rows: [] }));

const sqlitePoint = sqliteCustomType<{ data: string; driverData: string }>({
	dataType: () => 'point',
	selectFromDb: (column) => sql`AsText(${column})`,
});
const sqlitePlaces = sqliteTable('places', { id: sqliteInteger('id'), location: sqlitePoint('location') });
const sqliteDb = sqliteDrizzle(async () => ({ rows: [] }));

describe('customType selectFromDb', () => {
	test('pg: wraps the column in select and returning', ({ expect }) => {
		expect(pgDb.select().from(places).toSQL().sql).toBe(
			'select "id", ST_AsText("location") from "places"',
		);
		expect(pgDb.insert(places).values({ id: 1 }).returning().toSQL().sql).toContain(
			'returning "id", ST_AsText("location")',
		);
	});

	test('pg: qualified column reference on join (not single table)', ({ expect }) => {
		const other = pgTable('other', { id: integer('id') });
		const query = pgDb.select().from(places).innerJoin(other, sql`true`).toSQL().sql;
		expect(query).toContain('ST_AsText("places"."location")');
	});

	test('pg: custom types without selectFromDb are unchanged', ({ expect }) => {
		const plain = customType<{ data: string }>({ dataType: () => 'text' });
		const t = pgTable('t', { v: plain('v') });
		expect(pgDb.select().from(t).toSQL().sql).toBe('select "v" from "t"');
	});

	test('mysql: wraps the column in select', ({ expect }) => {
		expect(mysqlDb.select().from(mysqlPlaces).toSQL().sql).toBe(
			'select `id`, ST_AsText(`location`) from `places`',
		);
	});

	test('sqlite: wraps the column in select', ({ expect }) => {
		expect(sqliteDb.select().from(sqlitePlaces).toSQL().sql).toBe(
			'select "id", AsText("location") from "places"',
		);
	});
});
