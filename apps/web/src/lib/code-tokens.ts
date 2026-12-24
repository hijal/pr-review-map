export type CodeColor = 'comment' | 'keyword' | 'string' | 'constant';

export type CodeToken = { text: string; color?: CodeColor };

// Empty parts are shown without colours
export type FindingCode = { evidence?: CodeToken[]; before?: CodeToken[]; after?: CodeToken[] };

export type ReviewCode = Map<string, FindingCode>;
