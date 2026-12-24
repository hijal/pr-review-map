import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATA_DIR: {
		description: 'Folder for the database and temporary files',
		schema: (value) => value
	}
});
