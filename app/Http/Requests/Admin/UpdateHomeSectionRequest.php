<?php

namespace App\Http\Requests\Admin;

use App\Support\HomeContentDefaults;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateHomeSectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $section = (string) $this->route('section');
        $safeHref = function (string $attribute, mixed $value, Closure $fail): void {
            if (! is_string($value)) {
                $fail('Tautan harus berupa teks.');

                return;
            }

            $trimmed = trim($value);
            if ($trimmed === '') {
                $fail('Tautan tidak boleh kosong.');

                return;
            }

            if (preg_match('/^\s*(javascript|data|vbscript):/i', $trimmed)) {
                $fail('Skema tautan tidak diizinkan.');

                return;
            }

            $isRelative = str_starts_with($trimmed, '/') && ! str_starts_with($trimmed, '//');
            $isHttp = preg_match('/^https?:\/\//i', $trimmed) === 1 && filter_var($trimmed, FILTER_VALIDATE_URL) !== false;

            if (! $isRelative && ! $isHttp) {
                $fail('Tautan harus diawali "/" (rute internal) atau URL http(s) yang valid.');
            }
        };

        $iconRule = ['required', 'string', Rule::in(HomeContentDefaults::ICON_WHITELIST)];
        $colorThemeRule = ['required', 'string', Rule::in(HomeContentDefaults::COLOR_THEME_WHITELIST)];

        return match ($section) {
            'seo' => [
                'meta_title' => ['required', 'string', 'max:160'],
                'meta_description' => ['required', 'string', 'max:320'],
                'page_title' => ['required', 'string', 'max:120'],
            ],
            'hero' => [
                'badge_text' => ['required', 'string', 'max:80'],
                'title_prefix' => ['required', 'string', 'max:120'],
                'title_highlight' => ['required', 'string', 'max:120'],
                'subtitle' => ['required', 'string', 'max:400'],
                'search_placeholder' => ['required', 'string', 'max:80'],
                'show_category_chips' => ['required', 'boolean'],
                'max_category_chips' => ['required', 'integer', 'min:1', 'max:8'],
                'primary_cta.label' => ['required', 'string', 'max:50'],
                'primary_cta.href' => ['required', 'string', 'max:255', $safeHref],
                'secondary_cta.label' => ['required', 'string', 'max:50'],
                'secondary_cta.href' => ['required', 'string', 'max:255', $safeHref],
                'mockup.enabled' => ['required', 'boolean'],
                'mockup.browser_url' => ['required', 'string', 'max:80'],
                'mockup.live_label' => ['required', 'string', 'max:20'],
                'mockup.eyebrow' => ['required', 'string', 'max:40'],
                'mockup.title' => ['required', 'string', 'max:80'],
                'mockup.status_badge' => ['required', 'string', 'max:30'],
                'mockup.stat_cards' => ['required', 'array', 'min:1', 'max:4'],
                'mockup.stat_cards.*.label' => ['required', 'string', 'max:40'],
                'mockup.stat_cards.*.value' => ['required', 'string', 'max:40'],
                'mockup.stat_cards.*.tone' => ['required', 'string', Rule::in(['neutral', 'rose', 'emerald'])],
                'mockup.terminal_title' => ['required', 'string', 'max:40'],
                'mockup.terminal_badge' => ['required', 'string', 'max:20'],
                'mockup.terminal_lines' => ['required', 'array', 'min:1', 'max:6'],
                'mockup.terminal_lines.*' => ['required', 'string', 'max:100'],
                'mockup.badge_top.icon' => $iconRule,
                'mockup.badge_top.text' => ['required', 'string', 'max:40'],
                'mockup.badge_bottom.icon' => $iconRule,
                'mockup.badge_bottom.text' => ['required', 'string', 'max:40'],
            ],
            'trust_bar' => [
                'enabled' => ['required', 'boolean'],
                'items' => ['required', 'array', 'min:1', 'max:6'],
                'items.*.icon' => $iconRule,
                'items.*.color_theme' => $colorThemeRule,
                'items.*.title' => ['required', 'string', 'max:60'],
                'items.*.description' => ['required', 'string', 'max:160'],
            ],
            'bento' => [
                'enabled' => ['required', 'boolean'],
                'eyebrow' => ['required', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:120'],
                'subtitle' => ['required', 'string', 'max:300'],
                'cards' => ['required', 'array', 'min:1', 'max:4'],
                'cards.*.icon' => $iconRule,
                'cards.*.title' => ['required', 'string', 'max:80'],
                'cards.*.description' => ['required', 'string', 'max:300'],
                'cards.*.col_span' => ['required', 'integer', 'in:1,2,3'],
                'cta_banner.enabled' => ['required', 'boolean'],
                'cta_banner.icon' => $iconRule,
                'cta_banner.title' => ['required', 'string', 'max:100'],
                'cta_banner.description' => ['required', 'string', 'max:250'],
                'cta_banner.button_label' => ['required', 'string', 'max:50'],
                'cta_banner.button_href' => ['required', 'string', 'max:255', $safeHref],
            ],
            'featured_section' => [
                'eyebrow' => ['required', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:80'],
                'subtitle' => ['required', 'string', 'max:200'],
                'view_all_label' => ['required', 'string', 'max:50'],
                'selection_mode' => ['required', 'string', Rule::in(HomeContentDefaults::SELECTION_MODES)],
                'limit' => ['required', 'integer', 'min:3', 'max:12'],
            ],
            'faq' => [
                'enabled' => ['required', 'boolean'],
                'badge_text' => ['required', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:120'],
                'subtitle' => ['required', 'string', 'max:220'],
                'items' => ['present', 'array', 'max:20'],
                'items.*.question' => ['required', 'string', 'max:200'],
                'items.*.answer' => ['required', 'string', 'max:1000'],
            ],
            'footer' => [
                'description' => ['required', 'string', 'max:500'],
                'trust_badge' => ['required', 'string', 'max:80'],
                'copyright_text' => ['required', 'string', 'max:120'],
                'subfooter_note' => ['required', 'string', 'max:120'],
                'whatsapp_cta_message' => ['required', 'string', 'max:250'],
                'products_column.title' => ['required', 'string', 'max:50'],
                'products_column.links' => ['required', 'array', 'min:1', 'max:10'],
                'products_column.links.*.label' => ['required', 'string', 'max:60'],
                'products_column.links.*.href' => ['required', 'string', 'max:255', $safeHref],
                'products_column.links.*.is_external' => ['required', 'boolean'],
                'account_column_title' => ['required', 'string', 'max:50'],
                'legal_column.title' => ['required', 'string', 'max:50'],
                'legal_column.links' => ['required', 'array', 'min:1', 'max:10'],
                'legal_column.links.*.label' => ['required', 'string', 'max:60'],
                'legal_column.links.*.href' => ['required', 'string', 'max:255', $safeHref],
                'legal_column.links.*.is_external' => ['required', 'boolean'],
            ],
            default => [],
        };
    }
}
