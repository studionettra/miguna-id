<?php

namespace App\Http\Requests\Admin;

use App\Models\ProductBundle;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UpdateBundleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('slug')) {
            $normalizedSlug = Str::slug((string) $this->input('slug'));
            $this->merge(['slug' => $normalizedSlug !== '' ? $normalizedSlug : null]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        /** @var ProductBundle|null $bundle */
        $bundle = $this->route('bundle');

        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('product_bundles', 'slug')->ignore($bundle?->id),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'discount_percentage' => ['required', 'integer', 'min:1', 'max:99'],
            'is_active' => ['boolean'],
            'product_ids' => ['required', 'array', 'min:2'],
            'product_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('products', 'id')->where('is_active', true),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'product_ids.required' => 'Pilih minimal 2 produk untuk paket bundle.',
            'product_ids.min' => 'Paket bundle harus berisi minimal 2 produk aktif.',
            'product_ids.*.exists' => 'Produk yang dipilih tidak ditemukan atau sedang tidak aktif.',
        ];
    }
}
