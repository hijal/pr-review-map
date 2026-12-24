<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = HTMLButtonAttributes & { variant?: 'default' | 'primary' | 'danger' };

	let { children, variant = 'default', ...rest }: Props = $props();

	const styles: Record<NonNullable<Props['variant']>, string> = {
		default: 'border-line bg-control text-ink hover:border-line-strong hover:bg-control-hover',
		primary: 'border-primary bg-primary font-semibold text-white hover:bg-primary-hover',
		danger: 'border-line bg-control text-accent hover:border-accent-line hover:bg-accent-bg'
	};
</script>

<button
	class={[
		'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium shadow-2xs transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:cursor-default disabled:opacity-55 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100',
		styles[variant]
	]}
	{...rest}
>
	{@render children?.()}
</button>
