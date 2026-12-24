<script lang="ts">
	import Select from '#lib/components/Select.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		label: string;
		value: string | undefined;
		options: { value: string; label: string }[];
		onchange: (value: string) => void;
	};

	let { label, value, options, onchange }: Props = $props();
</script>

<Select
	{label}
	value={value ?? ''}
	options={[{ value: '', label: m.filter_all() }, ...options]}
	{onchange}
/>
