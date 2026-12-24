<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	let { children, ...rest }: HTMLButtonAttributes = $props();
</script>

<button
	class="min-h-11 cursor-pointer rounded border border-ink px-4 font-medium hover:bg-ink hover:text-surface disabled:cursor-default disabled:opacity-60"
	{...rest}
>
	{@render children?.()}
</button>
