import type { UnreadReason } from './prepare-files.ts';

type Texts = {
	notRated: string;
	copyOf: (path: string) => string;
	raised: (title: string) => string;
	unread: Record<UnreadReason, string>;
	unreadGap: (path: string, reason: string) => string;
	readMore: (paths: string) => string;
	noTools: string;
	readLimit: string;
	notVerified: string;
	badEvidence: string;
	unknownFile: string;
};

const en: Texts = {
	notRated: 'The reviewer gave no rating for this file. Read it yourself.',
	copyOf: (path) => `Exact copy of ${path}.`,
	raised: (title) => `It has a high finding: ${title}`,
	unread: {
		binary: 'Binary file, so it was not read.',
		secret: 'This kind of file usually holds secrets, so it was not opened.',
		submodule: 'Submodule, so its content was not read.',
		'too-large': 'The file is too large, so it was not read.',
		missing: 'The file could not be read.',
		cut: 'The file is long, so only its first part was read.'
	},
	unreadGap: (path, reason) => `${path}: ${reason}`,
	readMore: (paths) => `Unchanged files that were also read: ${paths}`,
	noTools: "The AI model can't use tools, so no unchanged files were read.",
	readLimit: 'The limit on extra files was reached, so more files may matter.',
	notVerified: 'The findings were not checked a second time.',
	badEvidence: 'The quoted lines are not in the file.',
	unknownFile: 'It points to a file that this pull request does not change.'
};

const bn: Texts = {
	notRated: 'রিভিউয়ার এই ফাইলের ঝুঁকি বলেনি। নিজে পড়ে দেখুন।',
	copyOf: (path) => `${path}-এর হুবহু কপি।`,
	raised: (title) => `এতে বেশি গুরুত্বের একটি সমস্যা আছে: ${title}`,
	unread: {
		binary: 'বাইনারি ফাইল, তাই পড়া হয়নি।',
		secret: 'এমন ফাইলে সাধারণত গোপন তথ্য থাকে, তাই খোলা হয়নি।',
		submodule: 'সাবমডিউল, তাই ভেতরের ফাইল পড়া হয়নি।',
		'too-large': 'ফাইলটি অনেক বড়, তাই পড়া হয়নি।',
		missing: 'ফাইলটি পড়া যায়নি।',
		cut: 'ফাইলটি লম্বা, তাই শুধু প্রথম অংশ পড়া হয়েছে।'
	},
	unreadGap: (path, reason) => `${path}: ${reason}`,
	readMore: (paths) => `বদলায়নি এমন যেসব ফাইলও পড়া হয়েছে: ${paths}`,
	noTools: 'এই AI মডেল টুল ব্যবহার করতে পারে না, তাই বাড়তি কোনো ফাইল পড়া হয়নি।',
	readLimit: 'বাড়তি ফাইল পড়ার লিমিট শেষ হয়েছে, তাই দরকারি কিছু বাদ থাকতে পারে।',
	notVerified: 'সমস্যাগুলো দ্বিতীয়বার যাচাই করা হয়নি।',
	badEvidence: 'উদ্ধৃত লাইনগুলো ফাইলে নেই।',
	unknownFile: 'এটি এমন একটি ফাইলের কথা বলে, যা এই পুল রিকোয়েস্ট বদলায়নি।'
};

export function getTexts(language: string) {
	return language === 'bn' ? bn : en;
}
