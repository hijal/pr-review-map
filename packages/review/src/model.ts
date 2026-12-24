export type ToolCall = { id: string; name: string; args: unknown };

export type ModelReply = { text: string; toolCalls: ToolCall[] };

export type ChatInput =
	{ type: 'text'; text: string } | { type: 'tool-result'; call: ToolCall; text: string };

export type Tool = { name: string; description: string; parameters: Record<string, unknown> };

export type ChatOptions = {
	instructions: string;
	schema: Record<string, unknown>;
	tools: Tool[];
};

export type Chat = {
	send: (input: ChatInput[], options: { allowTools: boolean }) => Promise<ModelReply>;
};

export type ReviewModel = {
	provider: string;
	model: string;
	startChat: (options: ChatOptions) => Chat;
};

export type Reviewer = { model: ReviewModel; canUseTools: boolean };

export type Usage = { tokens: number; cost: number };

export type Meter = {
	// Waits for a short limit, and throws when a long one is reached
	beforeRequest: () => Promise<void>;
	afterRequest: (usage: Usage) => void;
};
