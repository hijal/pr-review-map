export type PrLink = { owner: string; repo: string; number: number };

const PR_PATH = /^\/([A-Za-z0-9-]{1,39})\/([\w.-]{1,100})\/pull\/([1-9]\d{0,8})(?:\/|$)/;

export function parsePrLink(link: string): PrLink | undefined {
	const url = URL.parse(link.trim());
	if (url?.protocol !== 'https:' || url.host !== 'github.com') {
		return undefined;
	}

	const match = PR_PATH.exec(url.pathname);
	if (!match) {
		return undefined;
	}
	return { owner: match[1], repo: match[2], number: Number(match[3]) };
}
