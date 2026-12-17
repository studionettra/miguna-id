<?php

namespace App\Http\Requests\Admin;

use App\Support\HtmlSanitizer;
use App\Support\LegalContentDefaults;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateLegalPageRequest extends FormRequest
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
        return [
            'badge_text' => ['required', 'string', 'max:80'],
            'title' => ['required', 'string', 'max:120'],
            'intro' => ['required', 'string', 'max:600'],
            'updated_at' => ['required', 'string', 'max:60'],
            'meta_title' => ['required', 'string', 'max:160'],
            'meta_description' => ['required', 'string', 'max:320'],
            'sections' => ['required', 'array', 'min:1', 'max:25'],
            'sections.*.title' => ['required', 'string', 'max:160'],
            'sections.*.body' => ['required', 'string', 'max:25000'],
            'sections.*.highlight_title' => ['nullable', 'string', 'max:160'],
            'sections.*.highlight_body' => ['nullable', 'string', 'max:15000'],
            'sections.*.highlight_tone' => ['required', 'string', Rule::in(LegalContentDefaults::HIGHLIGHT_TONES)],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $sections = $this->input('sections');
            if (! is_array($sections)) {
                return;
            }

            foreach ($sections as $index => $section) {
                $rawBody = is_array($section) ? (string) ($section['body'] ?? '') : '';
                $sanitized = HtmlSanitizer::sanitize($rawBody);
                if (trim(strip_tags($sanitized)) === '') {
                    $validator->errors()->add(
                        "sections.{$index}.body",
                        'Isi pasal wajib mengandung teks yang valid.'
                    );
                }
            }
        });
    }

    /**
     * Return validated and HTML-sanitized legal page payload.
     *
     * @return array<string, mixed>
     */
    public function sanitizedPayload(): array
    {
        $validated = $this->validated();

        $sections = array_values(array_map(static function (array $section): array {
            $highlightTitle = trim((string) ($section['highlight_title'] ?? ''));
            $highlightBody = HtmlSanitizer::sanitize((string) ($section['highlight_body'] ?? ''));

            if (trim(strip_tags($highlightBody)) === '') {
                $highlightBody = '';
            }

            return [
                'title' => trim((string) $section['title']),
                'body' => HtmlSanitizer::sanitize((string) $section['body']),
                'highlight_title' => $highlightTitle,
                'highlight_body' => $highlightBody,
                'highlight_tone' => (string) $section['highlight_tone'],
            ];
        }, $validated['sections']));

        return [
            'badge_text' => trim((string) $validated['badge_text']),
            'title' => trim((string) $validated['title']),
            'intro' => trim((string) $validated['intro']),
            'updated_at' => trim((string) $validated['updated_at']),
            'meta_title' => trim((string) $validated['meta_title']),
            'meta_description' => trim((string) $validated['meta_description']),
            'sections' => $sections,
        ];
    }
}
