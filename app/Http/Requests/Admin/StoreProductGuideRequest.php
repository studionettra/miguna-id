<?php

namespace App\Http\Requests\Admin;

use App\Support\HtmlSanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StoreProductGuideRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $slugSource = trim((string) $this->input('slug', ''));
        if ($slugSource === '') {
            $slugSource = (string) $this->input('title', '');
        }

        $this->merge([
            'slug' => Str::slug($slugSource),
            'is_published' => $this->boolean('is_published', true),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:200'],
            'slug' => ['required', 'string', 'max:200', 'regex:/^[a-z0-9-]+$/', Rule::unique('product_guides', 'slug')],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'scope' => ['required', Rule::in(['global', 'product'])],
            'estimated_minutes' => ['nullable', 'integer', 'min:1', 'max:600'],
            'version_label' => ['nullable', 'string', 'max:40'],
            'footer_note' => ['nullable', 'string', 'max:255'],
            'is_published' => ['boolean'],
            'intro_html' => ['nullable', 'string', 'max:20000'],
            'requirements' => ['nullable', 'array', 'max:20'],
            'requirements.*' => ['nullable', 'string', 'max:255'],
            'comparison_blocks' => ['nullable', 'array', 'max:2'],
            'comparison_blocks.*.label' => ['required_with:comparison_blocks.*', 'string', 'max:120'],
            'comparison_blocks.*.url' => ['required_with:comparison_blocks.*', 'string', 'max:300'],
            'comparison_blocks.*.note' => ['nullable', 'string', 'max:300'],
            'comparison_blocks.*.is_recommended' => ['nullable', 'boolean'],
            'steps' => ['required', 'array', 'min:1', 'max:30'],
            'steps.*.id' => ['nullable', 'string', 'max:80'],
            'steps.*.title' => ['required', 'string', 'max:200'],
            'steps.*.body_html' => ['nullable', 'string', 'max:30000'],
            'steps.*.image_path' => ['nullable', 'string', 'max:500'],
            'steps.*.image_alt' => ['nullable', 'string', 'max:255'],
            'steps.*.code_blocks' => ['nullable', 'array', 'max:10'],
            'steps.*.code_blocks.*.label' => ['nullable', 'string', 'max:120'],
            'steps.*.code_blocks.*.content' => ['required_with:steps.*.code_blocks.*', 'string', 'max:5000'],
            'steps.*.code_blocks.*.hint' => ['nullable', 'string', 'max:200'],
            'steps.*.code_blocks.*.copyable' => ['nullable', 'boolean'],
            'steps.*.key_values' => ['nullable', 'array', 'max:20'],
            'steps.*.key_values.*.key' => ['required_with:steps.*.key_values.*', 'string', 'max:160'],
            'steps.*.key_values.*.value' => ['required_with:steps.*.key_values.*', 'string', 'max:500'],
            'steps.*.callouts' => ['nullable', 'array', 'max:10'],
            'steps.*.callouts.*.variant' => ['required_with:steps.*.callouts.*', Rule::in(['info', 'tip', 'warning', 'dialog'])],
            'steps.*.callouts.*.title' => ['nullable', 'string', 'max:200'],
            'steps.*.callouts.*.body_html' => ['nullable', 'string', 'max:10000'],
            'steps.*.callouts.*.dialog_steps' => ['nullable', 'array', 'max:10'],
            'steps.*.callouts.*.dialog_steps.*' => ['nullable', 'string', 'max:1000'],
            'faqs' => ['nullable', 'array', 'max:20'],
            'faqs.*.question' => ['required_with:faqs.*', 'string', 'max:255'],
            'faqs.*.answer_html' => ['required_with:faqs.*', 'string', 'max:10000'],
        ];
    }

    /**
     * Produce sanitized persistence attributes from validated input.
     *
     * @return array<string, mixed>
     */
    public function sanitizedAttributes(): array
    {
        $validated = $this->validated();

        $requirements = array_values(array_filter(array_map(
            static fn (mixed $item): string => trim((string) ($item ?? '')),
            $validated['requirements'] ?? []
        ), static fn (string $item): bool => $item !== ''));

        $comparisonBlocks = [];
        foreach (($validated['comparison_blocks'] ?? []) as $comp) {
            if (! is_array($comp)) {
                continue;
            }

            $comparisonBlocks[] = [
                'label' => trim((string) ($comp['label'] ?? '')),
                'url' => trim((string) ($comp['url'] ?? '')),
                'note' => trim((string) ($comp['note'] ?? '')),
                'is_recommended' => (bool) ($comp['is_recommended'] ?? false),
            ];
        }

        $steps = [];
        foreach (($validated['steps'] ?? []) as $index => $step) {
            if (! is_array($step)) {
                continue;
            }

            $rawImagePath = trim((string) ($step['image_path'] ?? ''));
            $safeImagePath = ($rawImagePath !== '' && str_starts_with($rawImagePath, 'guide-media/') && ! str_contains($rawImagePath, '..'))
                ? $rawImagePath
                : null;

            $codeBlocks = [];
            foreach (($step['code_blocks'] ?? []) as $block) {
                if (! is_array($block) || trim((string) ($block['content'] ?? '')) === '') {
                    continue;
                }

                $codeBlocks[] = [
                    'label' => trim((string) ($block['label'] ?? '')),
                    'content' => (string) ($block['content'] ?? ''),
                    'hint' => trim((string) ($block['hint'] ?? '')),
                    'copyable' => (bool) ($block['copyable'] ?? true),
                ];
            }

            $keyValues = [];
            foreach (($step['key_values'] ?? []) as $row) {
                if (! is_array($row) || trim((string) ($row['key'] ?? '')) === '') {
                    continue;
                }

                $keyValues[] = [
                    'key' => trim((string) ($row['key'] ?? '')),
                    'value' => trim((string) ($row['value'] ?? '')),
                ];
            }

            $callouts = [];
            foreach (($step['callouts'] ?? []) as $callout) {
                if (! is_array($callout)) {
                    continue;
                }

                $dialogSteps = array_values(array_filter(array_map(
                    static fn (mixed $line): string => HtmlSanitizer::sanitize(trim((string) ($line ?? ''))),
                    $callout['dialog_steps'] ?? []
                ), static fn (string $line): bool => $line !== ''));

                $callouts[] = [
                    'variant' => (string) ($callout['variant'] ?? 'info'),
                    'title' => trim((string) ($callout['title'] ?? '')),
                    'body_html' => HtmlSanitizer::sanitize((string) ($callout['body_html'] ?? '')),
                    'dialog_steps' => $dialogSteps,
                ];
            }

            $stepId = Str::slug((string) ($step['id'] ?? '')) ?: ('step-'.($index + 1));

            $steps[] = [
                'id' => $stepId,
                'title' => trim((string) ($step['title'] ?? '')),
                'body_html' => HtmlSanitizer::sanitize((string) ($step['body_html'] ?? '')),
                'image_path' => $safeImagePath,
                'image_alt' => trim((string) ($step['image_alt'] ?? '')),
                'code_blocks' => $codeBlocks,
                'key_values' => $keyValues,
                'callouts' => $callouts,
            ];
        }

        $faqs = [];
        foreach (($validated['faqs'] ?? []) as $faq) {
            if (! is_array($faq) || trim((string) ($faq['question'] ?? '')) === '') {
                continue;
            }

            $faqs[] = [
                'question' => trim((string) ($faq['question'] ?? '')),
                'answer_html' => HtmlSanitizer::sanitize((string) ($faq['answer_html'] ?? '')),
            ];
        }

        return [
            'title' => trim((string) $validated['title']),
            'slug' => (string) $validated['slug'],
            'subtitle' => isset($validated['subtitle']) && trim((string) $validated['subtitle']) !== ''
                ? trim((string) $validated['subtitle'])
                : null,
            'scope' => (string) $validated['scope'],
            'estimated_minutes' => isset($validated['estimated_minutes']) && $validated['estimated_minutes'] !== ''
                ? (int) $validated['estimated_minutes']
                : null,
            'version_label' => isset($validated['version_label']) && trim((string) $validated['version_label']) !== ''
                ? trim((string) $validated['version_label'])
                : null,
            'footer_note' => isset($validated['footer_note']) && trim((string) $validated['footer_note']) !== ''
                ? trim((string) $validated['footer_note'])
                : null,
            'is_published' => (bool) ($validated['is_published'] ?? true),
            'intro_html' => HtmlSanitizer::sanitize($validated['intro_html'] ?? null),
            'requirements' => $requirements,
            'comparison_blocks' => $comparisonBlocks,
            'steps' => $steps,
            'faqs' => $faqs,
        ];
    }
}
