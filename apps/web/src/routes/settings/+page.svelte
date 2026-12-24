<script lang="ts">
	import { GEMINI, OPENROUTER } from '@pr-review-map/core';
	import { untrack } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import Select from '#lib/components/Select.svelte';
	import Checkbox from '#lib/components/settings/Checkbox.svelte';
	import Connections from '#lib/components/settings/Connections.svelte';
	import ModelPicker from '#lib/components/settings/ModelPicker.svelte';
	import NumberField from '#lib/components/settings/NumberField.svelte';
	import OtherProviders from '#lib/components/settings/OtherProviders.svelte';
	import Usage from '#lib/components/settings/Usage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isLocale, setLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	const LANGUAGES = [
		{ value: 'en', label: 'English' },
		{ value: 'bn', label: 'বাংলা' }
	];

	let { data }: PageProps = $props();

	const settings = $state(untrack(() => structuredClone(data.settings)));
	let saving = $state(false);
	let saved = $state(false);
	let problem = $state('');

	const providers = $derived([
		GEMINI,
		OPENROUTER,
		...settings.otherProviders.map((provider) => provider.id).filter(Boolean)
	]);

	function changeLanguage(language: string) {
		if (isLocale(language)) {
			void setLocale(language);
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		saved = false;
		problem = '';
		try {
			const response = await fetch('/api/settings', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(settings)
			});
			if (response.ok) {
				saved = true;
				await invalidateAll();
			} else {
				problem = m.settings_invalid();
			}
		} catch {
			problem = m.settings_failed();
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>{m.settings_title()} · {m.app_name()}</title>
</svelte:head>

<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.settings_title()}</h1>

<Panel title={m.language_title()}>
	<Select
		label={m.language_label()}
		value={getLocale()}
		options={LANGUAGES}
		onchange={changeLanguage}
	/>
</Panel>

<Connections />
<Usage
	today={data.usageToday}
	monthlyCost={data.monthlyCost}
	monthlyCostLimit={data.settings.monthlyCostLimit}
	resetsAt={data.usageResetsAt}
/>

<form onsubmit={save}>
	<Panel title={m.models_title()}>
		<p class="mb-4 text-sm text-muted">{m.models_help()}</p>
		<div class="space-y-6">
			<ModelPicker
				title={m.model_analyzer()}
				bind:choice={settings.analyzer}
				{providers}
				geminiModels={data.geminiModels}
				testRequests={data.testRequests}
			/>
			<ModelPicker
				title={m.model_verifier()}
				help={m.model_verifier_help()}
				bind:choice={settings.verifier}
				{providers}
				geminiModels={data.geminiModels}
				testRequests={data.testRequests}
			/>
		</div>
	</Panel>

	<Panel title={m.gemini_title()}>
		<Checkbox
			label={m.gemini_paid()}
			help={m.gemini_paid_help()}
			bind:checked={settings.geminiIsPaid}
		/>
		<div class="mt-4 max-w-xs">
			<NumberField
				label={m.cost_limit()}
				min="0"
				step="0.01"
				required
				bind:value={settings.monthlyCostLimit}
			/>
		</div>
	</Panel>

	<Panel title={m.openrouter_title()}>
		<Checkbox
			label={m.openrouter_paid()}
			help={m.openrouter_paid_help()}
			bind:checked={settings.openRouter.allowPaid}
		/>
		<p class="mt-2 text-sm">
			<a
				href="https://openrouter.ai/settings/privacy"
				rel="noreferrer"
				class="font-medium text-link underline"
			>
				{m.openrouter_privacy()}
			</a>
		</p>
		<div class="mt-4 grid gap-4 sm:grid-cols-2">
			<NumberField
				label={m.limit_per_minute()}
				required
				bind:value={settings.openRouter.requestsPerMinute}
			/>
			<NumberField
				label={m.limit_per_day()}
				required
				bind:value={settings.openRouter.requestsPerDay}
			/>
		</div>
	</Panel>

	<OtherProviders bind:providers={settings.otherProviders} />

	<Panel title={m.limits_title()}>
		<p class="mb-4 text-sm text-muted">{m.limits_help()}</p>
		<div class="grid gap-4 sm:grid-cols-2">
			<NumberField label={m.limit_requests()} required bind:value={settings.limits.requests} />
			<NumberField label={m.limit_tokens()} required bind:value={settings.limits.tokens} />
			<NumberField
				label={m.limit_minutes()}
				max="240"
				required
				bind:value={settings.limits.minutes}
			/>
			<NumberField
				label={m.limit_file_reads()}
				min="0"
				max="50"
				required
				bind:value={settings.limits.fileReads}
			/>
			<NumberField label={m.limit_large_files()} required bind:value={settings.limits.largeFiles} />
			<NumberField label={m.limit_large_lines()} required bind:value={settings.limits.largeLines} />
			<NumberField label={m.limit_max_files()} required bind:value={settings.limits.maxFiles} />
			<NumberField label={m.limit_max_lines()} required bind:value={settings.limits.maxLines} />
		</div>
	</Panel>

	<Panel title={m.keep_title()}>
		<div class="max-w-xs">
			<NumberField
				label={m.keep_label()}
				help={m.keep_help()}
				max="3650"
				bind:value={settings.keepDays}
			/>
		</div>
	</Panel>

	<div class="mt-6 flex flex-wrap items-center gap-3">
		<Button type="submit" variant="primary" disabled={saving}>{m.settings_save()}</Button>
		{#if problem}
			<p role="alert" class="text-sm font-medium text-accent">{problem}</p>
		{/if}
		<p role="status" class="text-sm font-medium text-success">
			{saved ? m.settings_saved() : ''}
		</p>
	</div>
</form>
