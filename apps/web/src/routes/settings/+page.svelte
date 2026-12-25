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
			<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-5">
				<path
					d="M8 0a8.2 8.2 0 0 1 .701.031C9.444.095 9.99.645 10.16 1.29l.288 1.107c.018.066.079.158.212.224.231.114.454.243.668.386.123.082.233.09.299.071l1.103-.303c.644-.176 1.392.021 1.82.63.27.385.506.792.704 1.218.315.675.111 1.422-.364 1.891l-.814.806c-.049.048-.098.147-.088.294.016.257.016.515 0 .772-.01.147.04.246.088.294l.814.806c.475.469.679 1.216.364 1.891a7.977 7.977 0 0 1-.704 1.217c-.428.61-1.176.807-1.82.63l-1.102-.302c-.067-.019-.177-.011-.3.071a5.909 5.909 0 0 1-.668.386c-.133.066-.194.158-.211.224l-.29 1.106c-.168.646-.715 1.196-1.458 1.26a8.006 8.006 0 0 1-1.402 0c-.743-.064-1.289-.614-1.458-1.26l-.289-1.106c-.018-.066-.079-.158-.212-.224a5.738 5.738 0 0 1-.668-.386c-.123-.082-.233-.09-.299-.071l-1.103.303c-.644.176-1.392-.021-1.82-.63a8.12 8.12 0 0 1-.704-1.218c-.315-.675-.111-1.422.363-1.891l.815-.806c.05-.048.098-.147.088-.294a6.214 6.214 0 0 1 0-.772c.01-.147-.038-.246-.088-.294l-.815-.806C.635 6.045.431 5.298.746 4.623a7.92 7.92 0 0 1 .704-1.217c.428-.61 1.176-.807 1.82-.63l1.102.302c.067.019.177.011.3-.071.214-.143.437-.272.668-.386.133-.066.194-.158.211-.224l.29-1.106C6.009.645 6.556.095 7.299.03 7.53.01 7.764 0 8 0Zm-.571 1.525c-.036.003-.108.036-.137.146l-.289 1.105c-.147.561-.549.967-.998 1.189-.173.086-.34.183-.5.29-.417.278-.97.423-1.529.27l-1.103-.303c-.109-.03-.175.016-.195.045-.22.312-.412.644-.573.99-.014.031-.021.11.059.19l.815.806c.411.406.562.957.53 1.456a4.709 4.709 0 0 0 0 .582c.032.499-.119 1.05-.53 1.456l-.815.806c-.081.08-.073.159-.059.19.162.346.353.677.573.989.02.03.085.076.195.046l1.102-.303c.56-.153 1.113-.008 1.53.27.161.107.328.204.501.29.447.222.85.629.997 1.189l.289 1.105c.029.109.101.143.137.146a6.6 6.6 0 0 0 1.142 0c.036-.003.108-.036.137-.146l.289-1.105c.147-.561.549-.967.998-1.189.173-.086.34-.183.5-.29.417-.278.97-.423 1.529-.27l1.103.303c.109.029.175-.016.195-.045.22-.313.411-.644.573-.99.014-.031.021-.11-.059-.19l-.815-.806c-.411-.406-.562-.957-.53-1.456a4.709 4.709 0 0 0 0-.582c-.032-.499.119-1.05.53-1.456l.815-.806c.081-.08.073-.159.059-.19a6.464 6.464 0 0 0-.573-.989c-.02-.03-.085-.076-.195-.046l-1.102.303c-.56.153-1.113.008-1.53-.27a4.44 4.44 0 0 0-.501-.29c-.447-.222-.85-.629-.997-1.189l-.289-1.105c-.029-.11-.101-.143-.137-.146a6.6 6.6 0 0 0-1.142 0ZM11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9.5 8a1.5 1.5 0 1 0-3.001.001A1.5 1.5 0 0 0 9.5 8Z"
				/>
			</svg>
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
						<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
							<path
								d="M3.75 2h3.5a.75.75 0 0 1 0 1.5h-3.5a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-3.5a.75.75 0 0 1 1.5 0v3.5A1.75 1.75 0 0 1 12.25 14h-8.5A1.75 1.75 0 0 1 2 12.25v-8.5C2 2.784 2.784 2 3.75 2Zm6.854-1h4.146a.25.25 0 0 1 .25.25v4.146a.25.25 0 0 1-.427.177L13.03 4.03 9.28 7.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.75-3.75-1.543-1.543A.25.25 0 0 1 10.604 1Z"
							/>
						</svg>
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
						<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4">
							<path
								d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
							/>
						</svg>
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
								<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
									<path
										d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
									/>
								</svg>
								{m.settings_saved()}
							</span>
						{/if}
					</p>
				</div>
			</div>
		</form>
	</div>
</div>
