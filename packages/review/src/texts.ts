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
	relatedRead: (paths: string) => string;
	partialSearch: string;
	uncertain: (title: string, path: string, reason: string) => string;
	noVerdict: string;
	disprovedGap: string;
	noMap: string;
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
		cut: 'The file is long, so only its first part was read.',
		hidden:
			'Part of the file looks like a private key, so it was hidden from the AI. Read it yourself.'
	},
	unreadGap: (path, reason) => `${path}: ${reason}`,
	readMore: (paths) => `Unchanged files that were also read: ${paths}`,
	noTools: "An AI model can't use tools, so it could not open more files by itself.",
	readLimit: 'The limit on extra files was reached, so more files may matter.',
	relatedRead: (paths) =>
		`Unchanged files where only the lines that use the changed code were read: ${paths}`,
	partialSearch:
		'Not all unchanged code was searched for uses of the changed code, so some may be missing.',
	uncertain: (title, path, reason) =>
		`Possible problem, not confirmed: ${title} (${path}). ${reason}`,
	noVerdict: 'The second check gave no answer for it.',
	disprovedGap: 'It repeats a finding that was dropped.',
	noMap: 'The AI could not make a usable map and tour for this review.',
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
		cut: 'ফাইলটি লম্বা, তাই শুধু প্রথম অংশ পড়া হয়েছে।',
		hidden: 'ফাইলের কিছু অংশ প্রাইভেট কী-এর মতো দেখায়, তাই তা AI-কে দেখানো হয়নি। নিজে পড়ে দেখুন।'
	},
	unreadGap: (path, reason) => `${path}: ${reason}`,
	readMore: (paths) => `বদলায়নি এমন যেসব ফাইলও পড়া হয়েছে: ${paths}`,
	noTools: 'একটি AI মডেল টুল ব্যবহার করতে পারে না, তাই সেটি নিজে থেকে বাড়তি ফাইল খুলতে পারেনি।',
	readLimit: 'বাড়তি ফাইল পড়ার লিমিট শেষ হয়েছে, তাই দরকারি কিছু বাদ থাকতে পারে।',
	relatedRead: (paths) =>
		`বদলায়নি এমন যেসব ফাইলের শুধু বদলানো কোড ব্যবহার করা লাইনগুলো পড়া হয়েছে: ${paths}`,
	partialSearch: 'বদলানো কোড কোথায় ব্যবহার হয় তা সব ফাইলে খোঁজা হয়নি, তাই কিছু বাদ থাকতে পারে।',
	uncertain: (title, path, reason) => `সম্ভাব্য সমস্যা, নিশ্চিত নয়: ${title} (${path})। ${reason}`,
	noVerdict: 'দ্বিতীয় যাচাইয়ে এটির কোনো উত্তর পাওয়া যায়নি।',
	disprovedGap: 'বাদ পড়া একটি সমস্যার কথাই এতে আবার বলা হয়েছে।',
	noMap: 'AI এই রিভিউয়ের জন্য ব্যবহারযোগ্য ম্যাপ ও ট্যুর বানাতে পারেনি।',
	badEvidence: 'উদ্ধৃত লাইনগুলো ফাইলে নেই।',
	unknownFile: 'এটি এমন একটি ফাইলের কথা বলে, যা এই পুল রিকোয়েস্ট বদলায়নি।'
};

export function getTexts(language: string) {
	return language === 'bn' ? bn : en;
}
