import { entityKind } from '~/entity.ts';

export class DrizzleError extends Error {
	static readonly [entityKind]: string = 'DrizzleError';

	constructor({ message, cause }: { message?: string; cause?: unknown }) {
		super(message, cause !== undefined ? { cause } : undefined);
		this.name = 'DrizzleError';
		if (cause !== undefined) {
			this.cause = cause;
		}
	}
}

export class DrizzleQueryError extends DrizzleError {
	static override readonly [entityKind]: string = 'DrizzleQueryError';

	constructor(
		public query: string,
		public params: any[],
		public override cause?: Error,
	) {
		super({
			message: `Failed query: ${query}\nparams: ${params}`
				+ (cause ? `\ncause: ${cause.message}` : ''),
			cause,
		});
		this.name = 'DrizzleQueryError';
		Error.captureStackTrace(this, DrizzleQueryError);
	}
}

export class TransactionRollbackError extends DrizzleError {
	static override readonly [entityKind]: string = 'TransactionRollbackError';

	constructor() {
		super({ message: 'Rollback' });
		this.name = 'TransactionRollbackError';
	}
}
