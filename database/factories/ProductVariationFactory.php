<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductVariation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductVariation>
 */
class ProductVariationFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'name' => $this->faker->word().' Edition',
            'price' => $this->faker->randomFloat(0, 50000, 500000),
            'delivery_type' => 'url',
            'platform_type' => 'gdrive',
            'access_strategy' => 'public_url',
            'requires_license_key' => false,
            'max_activations' => 1,
            'file_path' => null,
            'file_url' => 'https://drive.google.com/drive/folders/'.$this->faker->bothify('????????????'),
            'is_active' => true,
        ];
    }
}
