<?php

namespace Database\Factories;

use App\Models\ProductGuide;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ProductGuide>
 */
class ProductGuideFactory extends Factory
{
    protected $model = ProductGuide::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $words = fake()->words(3, true);
        $title = 'Panduan '.(is_array($words) ? implode(' ', $words) : $words);

        return [
            'title' => $title,
            'slug' => Str::slug($title).'-'.fake()->unique()->numberBetween(100, 9999),
            'subtitle' => fake()->sentence(6),
            'scope' => 'product',
            'estimated_minutes' => fake()->numberBetween(3, 15),
            'requirements' => ['Akun Google aktif', 'Koneksi internet'],
            'intro_html' => '<p>'.fake()->sentence(12).'</p>',
            'comparison_blocks' => null,
            'steps' => [
                [
                    'id' => 'step-1',
                    'title' => 'Salin Template',
                    'body_html' => '<p>Buka tautan template lalu klik <strong>Buat salinan</strong>.</p>',
                    'image_path' => null,
                    'image_alt' => null,
                    'code_blocks' => [
                        [
                            'label' => 'Tautan Template',
                            'content' => '{primary_url}',
                            'copyable' => true,
                            'hint' => 'Klik tombol: Buat salinan',
                        ],
                    ],
                    'key_values' => [],
                    'callouts' => [],
                ],
            ],
            'faqs' => [
                [
                    'question' => 'Apakah perlu biaya tambahan?',
                    'answer_html' => '<p>Tidak ada biaya tambahan.</p>',
                ],
            ],
            'version_label' => 'v1.0',
            'footer_note' => 'Data tersimpan di Google Drive Anda.',
            'is_published' => true,
        ];
    }

    public function global(): static
    {
        return $this->state(fn (): array => [
            'scope' => 'global',
        ]);
    }
}
