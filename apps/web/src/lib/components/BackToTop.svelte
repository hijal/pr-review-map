<script lang="ts">
	import { innerHeight, scrollY } from 'svelte/reactivity/window';
	import Icon from '#lib/components/Icon.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { scrollToY } from '#lib/smooth-scroll.ts';

	const isFarDown = $derived(
		scrollY.current !== undefined &&
			innerHeight.current !== undefined &&
			scrollY.current > innerHeight.current
	);
</script>

{#if isFarDown}
	<!-- Sticky, not fixed, so it never covers the end of the page -->
	<div class="pointer-events-none sticky bottom-4 z-10 flex justify-end px-4 pb-4">
		<button
			type="button"
			aria-label={m.back_to_top()}
			title={m.back_to_top()}
			onclick={() => scrollToY(0)}
			class="animate-reveal pointer-events-auto inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-control text-ink shadow-lg transition-colors duration-150 hover:border-line-strong hover:bg-control-hover motion-reduce:transition-none"
		>
			<Icon name="chevron-right" class="size-5 -rotate-90" />
		</button>
	</div>
{/if}
