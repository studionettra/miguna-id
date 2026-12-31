<?php

namespace App\Services;

use App\Models\ProductGuide;
use App\Models\SiteSetting;
use App\Support\HtmlSanitizer;

class GuidePlaceholderService
{
    /**
     * @var array<string, string>
     */
    public const AVAILABLE_PLACEHOLDERS = [
        '{product_title}' => 'Judul produk',
        '{variation_name}' => 'Nama varian yang dibeli',
        '{buyer_name}' => 'Nama pembeli',
        '{buyer_email}' => 'Email pembeli / Google',
        '{order_number}' => 'Nomor pesanan',
        '{license_key}' => 'Kunci lisensi aktif',
        '{primary_url}' => 'Tautan produk utama (/copy)',
        '{site_name}' => 'Nama toko',
    ];

    /**
     * Resolve a guide into a safe, render-ready array with placeholders substituted
     * and all private step images mapped to the provided authorized URL resolver.
     *
     * @param  array<string, string>  $context
     * @param  callable(string): string  $mediaUrlResolver
     * @return array<string, mixed>
     */
    public function present(ProductGuide $guide, array $context, callable $mediaUrlResolver): array
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $mergedContext = [
            '{product_title}' => (string) ($context['product_title'] ?? 'Produk Digital'),
            '{variation_name}' => (string) ($context['variation_name'] ?? 'Varian Produk'),
            '{buyer_name}' => (string) ($context['buyer_name'] ?? 'Pelanggan'),
            '{buyer_email}' => (string) ($context['buyer_email'] ?? 'email@example.com'),
            '{order_number}' => (string) ($context['order_number'] ?? '-'),
            '{license_key}' => (string) ($context['license_key'] ?? '-'),
            '{primary_url}' => (string) ($context['primary_url'] ?? 'https://docs.google.com/spreadsheets/d/[CONTOH_ID]/copy'),
            '{site_name}' => (string) $siteName,
        ];

        $steps = [];
        foreach (($guide->steps ?? []) as $index => $step) {

            $codeBlocks = [];
            foreach (($step['code_blocks'] ?? []) as $block) {
                if (! is_array($block)) {
                    continue;
                }

                $codeBlocks[] = [
                    'label' => $this->replacePlain((string) ($block['label'] ?? ''), $mergedContext),
                    'content' => $this->replacePlain((string) ($block['content'] ?? ''), $mergedContext),
                    'hint' => $this->replacePlain((string) ($block['hint'] ?? ''), $mergedContext),
                    'copyable' => (bool) ($block['copyable'] ?? true),
                ];
            }

            $keyValues = [];
            foreach (($step['key_values'] ?? []) as $row) {
                if (! is_array($row)) {
                    continue;
                }

                $keyValues[] = [
                    'key' => $this->replacePlain((string) ($row['key'] ?? ''), $mergedContext),
                    'value' => $this->replacePlain((string) ($row['value'] ?? ''), $mergedContext),
                ];
            }

            $callouts = [];
            foreach (($step['callouts'] ?? []) as $callout) {
                if (! is_array($callout)) {
                    continue;
                }

                $variant = in_array($callout['variant'] ?? '', ['info', 'tip', 'warning', 'dialog'], true)
                    ? (string) $callout['variant']
                    : 'info';

                $dialogItems = [];
                foreach (($callout['dialog_steps'] ?? []) as $dialogStep) {
                    if (is_string($dialogStep) && trim($dialogStep) !== '') {
                        $dialogItems[] = $this->replaceHtml(HtmlSanitizer::sanitize($dialogStep), $mergedContext);
                    }
                }

                $callouts[] = [
                    'variant' => $variant,
                    'title' => $this->replacePlain((string) ($callout['title'] ?? ''), $mergedContext),
                    'body_html' => $this->replaceHtml(HtmlSanitizer::sanitize((string) ($callout['body_html'] ?? '')), $mergedContext),
                    'dialog_steps' => $dialogItems,
                ];
            }

            $imagePath = isset($step['image_path']) && is_string($step['image_path']) && trim($step['image_path']) !== ''
                ? trim($step['image_path'])
                : null;

            $steps[] = [
                'id' => (string) ($step['id'] ?? ('step-'.($index + 1))),
                'title' => $this->replacePlain((string) ($step['title'] ?? ''), $mergedContext),
                'body_html' => $this->replaceHtml(HtmlSanitizer::sanitize((string) ($step['body_html'] ?? '')), $mergedContext),
                'image_url' => $imagePath !== null ? $mediaUrlResolver($imagePath) : null,
                'image_alt' => $this->replacePlain((string) ($step['image_alt'] ?? ''), $mergedContext),
                'code_blocks' => $codeBlocks,
                'key_values' => $keyValues,
                'callouts' => $callouts,
            ];
        }

        $comparisonBlocks = [];
        foreach (($guide->comparison_blocks ?? []) as $comp) {
            $comparisonBlocks[] = [
                'label' => $this->replacePlain($comp['label'], $mergedContext),
                'url' => $this->replacePlain($comp['url'], $mergedContext),
                'note' => $this->replacePlain((string) ($comp['note'] ?? ''), $mergedContext),
                'is_recommended' => (bool) ($comp['is_recommended'] ?? false),
            ];
        }

        $faqs = [];
        foreach (($guide->faqs ?? []) as $faq) {
            $faqs[] = [
                'question' => $this->replacePlain($faq['question'], $mergedContext),
                'answer_html' => $this->replaceHtml(HtmlSanitizer::sanitize($faq['answer_html']), $mergedContext),
            ];
        }

        $requirements = [];
        foreach (($guide->requirements ?? []) as $req) {
            if (trim($req) !== '') {
                $requirements[] = $this->replacePlain($req, $mergedContext);
            }
        }

        return [
            'id' => $guide->id,
            'title' => $this->replacePlain($guide->title, $mergedContext),
            'slug' => $guide->slug,
            'subtitle' => $guide->subtitle !== null ? $this->replacePlain($guide->subtitle, $mergedContext) : null,
            'scope' => $guide->scope,
            'estimated_minutes' => $guide->estimated_minutes,
            'version_label' => $guide->version_label,
            'footer_note' => $guide->footer_note !== null ? $this->replacePlain($guide->footer_note, $mergedContext) : null,
            'requirements' => $requirements,
            'intro_html' => $this->replaceHtml(HtmlSanitizer::sanitize($guide->intro_html), $mergedContext),
            'comparison_blocks' => $comparisonBlocks,
            'steps' => $steps,
            'faqs' => $faqs,
        ];
    }

    /**
     * Collect all private image paths referenced in a guide's steps.
     *
     * @param  ProductGuide|array<int, mixed>  $guideOrSteps
     * @return array<int, string>
     */
    public function extractImagePaths(ProductGuide|array $guideOrSteps): array
    {
        $steps = $guideOrSteps instanceof ProductGuide
            ? ($guideOrSteps->steps ?? [])
            : $guideOrSteps;

        $paths = [];
        foreach ($steps as $step) {
            if (! is_array($step)) {
                continue;
            }

            $path = $step['image_path'] ?? null;
            if (is_string($path) && trim($path) !== '') {
                $paths[] = trim($path);
            }
        }

        return array_values(array_unique($paths));
    }

    /**
     * @param  array<string, string>  $context
     */
    private function replacePlain(string $value, array $context): string
    {
        return strtr($value, $context);
    }

    /**
     * Escape every substituted placeholder value so dynamic data can never inject HTML/JS.
     *
     * @param  array<string, string>  $context
     */
    private function replaceHtml(string $html, array $context): string
    {
        $escapedContext = [];
        foreach ($context as $key => $val) {
            $escapedContext[$key] = e($val);
        }

        return strtr($html, $escapedContext);
    }
}
