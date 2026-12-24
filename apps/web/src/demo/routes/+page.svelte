<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.app_name()}</title>
</svelte:head>

<h1 class="text-2xl font-bold">{m.app_name()}</h1>
<p class="mt-4">{m.demo_intro()}</p>
<p class="mt-2">{m.demo_notice()}</p>
<a
	href={resolve('/reviews/[id]', { id: 'example' })}
	class="mt-4 inline-flex min-h-11 items-center font-medium underline"
>
	{m.open_example()}
</a>
