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
	import Icon from '#lib/components/Icon.svelte';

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
	const sections = [
		{ id: 'language', label: m.language_title },
		{ id: 'connections', label: m.checks_title },
		{ id: 'usage', label: m.usage_title },
		{ id: 'models', label: m.models_title },
		{ id: 'gemini', label: m.gemini_title },
		{ id: 'openrouter', label: m.openrouter_title },
		{ id: 'other-providers', label: m.others_title },
		{ id: 'limits', label: m.limits_title },
		{ id: 'keep', label: m.keep_title }
	];
</script>

<svelte:head>
	<title>{m.settings_title()} · {m.app_name()}</title>
</svelte:head>

<div class="animate-enter border-b border-line pb-4">
	<div class="flex items-center gap-3">
		<div
			class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-muted shadow-2xs"
		>
			<Icon name="gear" class="size-5" />
		</div>
		<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.settings_title()}</h1>
	</div>
</div>

<div class="mt-6 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:items-start lg:gap-8">
	<nav
		aria-label={m.settings_title()}
		class="animate-enter hidden rounded-lg border border-line bg-surface p-2 shadow-2xs lg:sticky lg:top-6 lg:block"
	>
		<ul class="space-y-0.5">
			{#each sections as section (section.id)}
				<li>
					<a
						href={`#${section.id}`}
						class="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:bg-subtle hover:text-ink motion-reduce:transition-none"
					>
						{section.label()}
					</a>
				</li>
			{/each}
		</ul>
	</nav>

	<div class="animate-enter-delay-1 min-w-0 space-y-6">
		<Panel title={m.language_title()} sectionId="language" spaced={false}>
			<div class="max-w-xs">
				<Select
					label={m.language_label()}
					value={getLocale()}
					options={LANGUAGES}
					onchange={changeLanguage}
				/>
			</div>
		</Panel>

		<Connections sectionId="connections" spaced={false} />
		<Usage
			sectionId="usage"
			spaced={false}
			today={data.usageToday}
			monthlyCost={data.monthlyCost}
			hasUnknownCost={data.hasUnknownCost}
			monthlyCostLimit={data.settings.monthlyCostLimit}
			resetsAt={data.usageResetsAt}
		/>

		<form class="space-y-6" onsubmit={save}>
			<Panel
				title={m.models_title()}
				description={m.models_help()}
				sectionId="models"
				spaced={false}
			>
				<div class="space-y-5">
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

			<Panel title={m.gemini_title()} sectionId="gemini" spaced={false}>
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

			<Panel title={m.openrouter_title()} sectionId="openrouter" spaced={false}>
				<Checkbox
					label={m.openrouter_paid()}
					help={m.openrouter_paid_help()}
					bind:checked={settings.openRouter.allowPaid}
				/>
				<p class="mt-3 text-sm">
					<a
						href="https://openrouter.ai/settings/privacy"
						rel="noreferrer"
						class="inline-flex min-h-11 items-center gap-1.5 font-medium text-link hover:underline"
					>
						{m.openrouter_privacy()}
						<Icon name="external-link" class="size-3.5" />
					</a>
				</p>
				<div class="mt-3 grid gap-4 sm:grid-cols-2">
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

			<OtherProviders
				sectionId="other-providers"
				spaced={false}
				bind:providers={settings.otherProviders}
			/>

			<Panel
				title={m.limits_title()}
				description={m.limits_help()}
				sectionId="limits"
				spaced={false}
			>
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
					<NumberField
						label={m.limit_large_files()}
						required
						bind:value={settings.limits.largeFiles}
					/>
					<NumberField
						label={m.limit_large_lines()}
						required
						bind:value={settings.limits.largeLines}
					/>
					<NumberField label={m.limit_max_files()} required bind:value={settings.limits.maxFiles} />
					<NumberField label={m.limit_max_lines()} required bind:value={settings.limits.maxLines} />
				</div>
			</Panel>

			<Panel title={m.keep_title()} sectionId="keep" spaced={false}>
				<div class="max-w-xs">
					<NumberField
						label={m.keep_label()}
						help={m.keep_help()}
						max="3650"
						bind:value={settings.keepDays}
					/>
				</div>
			</Panel>

			<div
				class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-subtle/60 px-4 py-3.5 shadow-2xs"
			>
				<div class="flex min-w-0 flex-wrap items-center gap-3">
					<Button type="submit" variant="primary" disabled={saving}>
						<Icon name="check" class="size-4" />
						{m.settings_save()}
					</Button>
					{#if problem}
						<p
							role="alert"
							class="animate-reveal rounded-md border border-accent-line bg-accent-bg px-3 py-1.5 text-sm font-medium text-accent"
						>
							{problem}
						</p>
					{/if}
					<p role="status" class="text-sm font-medium text-success">
						{#if saved}
							<span
								class="animate-reveal inline-flex items-center gap-1.5 rounded-full border border-success-line bg-success-bg px-3 py-1 text-xs font-semibold text-success"
							>
								<Icon name="check" class="size-3.5" />
								{m.settings_saved()}
							</span>
						{/if}
					</p>
				</div>
			</div>
		</form>
	</div>
</div>
