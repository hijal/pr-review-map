<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { testResultLabels } from '#lib/review-labels.ts';

	let { tests }: Pick<ReviewResult, 'tests'> = $props();
</script>

<Panel title={m.tests_title()}>
	{#each tests as test, index (index)}
		<div class="mb-6 wrap-anywhere">
			<h3 class="font-mono text-sm font-medium">{test.suite}</h3>
			<p class="mt-1 font-medium">{testResultLabels[test.result]()}</p>
			<p>{test.detail}</p>
			<dl class="mt-2 space-y-2">
				<div>
					<dt class="text-sm font-medium text-muted">{m.tests_covers()}</dt>
					<dd>{test.covers}</dd>
				</div>
				<div>
					<dt class="text-sm font-medium text-muted">{m.tests_missing()}</dt>
					<dd>{test.missing}</dd>
				</div>
			</dl>
		</div>
	{:else}
		<p>{m.tests_none()}</p>
	{/each}
</Panel>
