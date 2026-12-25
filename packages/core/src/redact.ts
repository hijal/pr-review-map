const HIDDEN = '[hidden]';

const SECRET_FILES = [
	/^\.env(\.(?!example$|sample$|template$).+)?$/,
	/\.(pem|key|p12|pfx|jks|keystore|kdbx)$/,
	/^id_(rsa|dsa|ecdsa|ed25519)$/,
	/^\.(npmrc|pypirc|netrc|git-credentials|htpasswd)$/,
	/^credentials(\.\w+)?$/,
	/^(client_secret|service[-_]account).*\.json$/
];

const PRIVATE_KEY =
	/-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----|$)/g;

const KNOWN_TOKENS = [
	/\bgh[pousr]_\w{30,}/g,
	/\bgithub_pat_\w{30,}/g,
	/\bglpat-[\w-]{20,}/g,
	/\bnpm_[A-Za-z0-9]{30,}/g,
	/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
	/\bAIza[\w-]{35}/g,
	/\bsk-[\w-]{20,}/g,
	/\b[rs]k_(?:live|test)_\w{16,}/g,
	/\bxox[abeoprs]-[\w-]{10,}/g,
	/\bhttps:\/\/hooks\.slack\.com\/services\/[\w/-]{20,}/g,
	// The dots are optional, because looking for them makes a long text without any very slow
	/\beyJ[\w-]{10,}(?:\.[\w-]*){0,2}/g
];

const URL_PASSWORD = /(:\/\/[^\s:/@]{0,200}:)[^\s/@]{1,200}(?=@)/g;
const AUTH_HEADER = /\b(bearer|basic)(\s+)[\w.~+/=-]{16,}/gi;

const SECRET_NAME =
	'[\\w.-]{0,60}(?:password|passwd|pwd|secret|token|api[_-]?key|private[_-]?key|access[_-]?key|credentials?)[\\w.-]{0,60}';
const QUOTED_VALUE = new RegExp(
	`(\\b${SECRET_NAME}["'\`]?\\s{0,10}(?::=|=>|[:=])\\s{0,10})(["'\`])(?!\\$\\{)(?:\\\\.|(?!\\2)[^\\\\\\n]){4,}\\\\?\\2`,
	'gi'
);
// Without quotes it is only a value when it has a digit, otherwise it is likely a type or a variable
const BARE_VALUE = new RegExp(
	`^([+ -]?\\s{0,80}(?:export\\s+)?${SECRET_NAME}\\s{0,10}[:=]\\s{0,10})(?=\\S*\\d)[\\w+/=@!#%^&*~-]{8,}[^\\S\\n]*$`,
	'gim'
);

export function isSecretFile(path: string) {
	const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase();
	return SECRET_FILES.some((pattern) => pattern.test(name));
}

// Everything after the start of a key is hidden, so this could also hide code
export function hasPrivateKey(text: string) {
	return text.search(PRIVATE_KEY) !== -1;
}

export function hideSecrets(text: string) {
	// Keeps the number of lines, so that line numbers still match the file
	let result = text.replace(PRIVATE_KEY, (key) => key.replace(/[^\r\n]+/g, HIDDEN));
	for (const pattern of KNOWN_TOKENS) {
		result = result.replace(pattern, HIDDEN);
	}
	return result
		.replace(URL_PASSWORD, `$1${HIDDEN}`)
		.replace(AUTH_HEADER, `$1$2${HIDDEN}`)
		.replace(QUOTED_VALUE, `$1$2${HIDDEN}$2`)
		.replace(BARE_VALUE, `$1${HIDDEN}`);
}
