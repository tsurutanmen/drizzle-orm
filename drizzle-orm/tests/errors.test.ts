import { describe, test } from 'vitest';
import { DrizzleError, DrizzleQueryError, is, TransactionRollbackError } from '~/index.ts';

describe.concurrent('errors', () => {
	test('DrizzleQueryError wraps the driver error', ({ expect }) => {
		const cause = Object.assign(
			new Error('duplicate key value violates unique constraint "users_email_key"'),
			{ code: '23505' },
		);
		const err = new DrizzleQueryError('insert into users (email) values ($1)', ['dup@example.com'], cause);

		expect(err).toBeInstanceOf(Error);
		expect(err).toBeInstanceOf(DrizzleError);
		expect(err.name).toBe('DrizzleQueryError');
		expect(err.query).toBe('insert into users (email) values ($1)');
		expect(err.params).toEqual(['dup@example.com']);
		expect(err.cause).toBe(cause);
		expect(err.message).toContain('Failed query: insert into users (email) values ($1)');
		expect(err.message).toContain('duplicate key value violates unique constraint');
	});

	test('DrizzleQueryError works without a cause', ({ expect }) => {
		const err = new DrizzleQueryError('select 1', []);
		expect(err.name).toBe('DrizzleQueryError');
		expect(err.cause).toBeUndefined();
		expect(err.message).toBe('Failed query: select 1\nparams: ');
	});

	test('is() recognizes DrizzleQueryError and does not throw for foreign errors', ({ expect }) => {
		const err = new DrizzleQueryError('select 1', [], new Error('boom'));
		expect(is(err, DrizzleQueryError)).toBe(true);
		expect(is(err, DrizzleError)).toBe(true);
		// e.g. an error coming from a duplicate copy of drizzle-orm
		expect(is(new Error('Failed query'), DrizzleQueryError)).toBe(false);
	});

	test('TransactionRollbackError has its own name', ({ expect }) => {
		const err = new TransactionRollbackError();
		expect(err).toBeInstanceOf(DrizzleError);
		expect(err.name).toBe('TransactionRollbackError');
		expect(is(err, TransactionRollbackError)).toBe(true);
	});
});
