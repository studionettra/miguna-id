<?php

namespace Database\Factories;

use App\Models\ProductGuide;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductVariationDeliverable>
 */
class ProductVariationDeliverableFactory extends Factory
{
    protected $model = ProductVariationDeliverable::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'product_variation_id' => ProductVariation::factory(),
            'type' => ProductVariationDeliverable::TYPE_URL,
            'label' => 'Salin Template Google Sheet',
            'description' => 'Buka tautan untuk membuat salinan di Google Drive Anda.',
            'target_url' => 'https://docs.google.com/spreadsheets/d/example123/copy',
            'product_guide_id' => null,
            'file_path' => null,
            'file_original_name' => null,
            'file_size_bytes' => null,
            'booking_channel' => null,
            'booking_instructions' => null,
            'sort_order' => 0,
            'is_active' => true,
        ];
    }

    public function guide(?ProductGuide $guide = null): static
    {
        return $this->state(fn (): array => [
            'type' => ProductVariationDeliverable::TYPE_GUIDE,
            'label' => 'Baca Panduan Aktivasi',
            'target_url' => null,
            'product_guide_id' => $guide !== null ? $guide->id : ProductGuide::factory(),
        ]);
    }

    public function booking(string $channel = 'ticket'): static
    {
        return $this->state(fn (): array => [
            'type' => ProductVariationDeliverable::TYPE_BOOKING,
            'label' => 'Ajukan Jadwal Google Meet',
            'target_url' => null,
            'booking_channel' => $channel,
            'booking_instructions' => 'Silakan ajukan jadwal sesi setup. Jangan kirimkan kata sandi akun Google Anda.',
        ]);
    }
}
