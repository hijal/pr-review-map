<script lang="ts">
	import type { AiSetup } from '@pr-review-map/core';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = { ai: AiSetup; canRename?: boolean; onconnectionchange?: () => void };

	let { ai = $bindable(), canRename = true, onconnectionchange }: Props = $props();
</script>

{#if canRename}
	<TextField
		label={m.ai_name()}
		pattern="[a-z0-9][a-z0-9\-]*"
		maxlength={50}
		bind:value={ai.provider}
	/>
{/if}
<TextField
	label={m.ai_url()}
	type="url"
	pattern="https://.+"
	maxlength={500}
	bind:value={ai.baseUrl}
	oninput={onconnectionchange}
/>
<TextField
	label={m.ai_key()}
	pattern="[A-Z][A-Z0-9_]*_API_KEY"
	maxlength={99}
	bind:value={ai.keyName}
	oninput={onconnectionchange}
/>
