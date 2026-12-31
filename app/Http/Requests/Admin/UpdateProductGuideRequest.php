<?php

namespace App\Http\Requests\Admin;

use App\Models\ProductGuide;
use Illuminate\Validation\Rule;

class UpdateProductGuideRequest extends StoreProductGuideRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $guideParam = $this->route('guide');
        $guideId = $guideParam instanceof ProductGuide
            ? $guideParam->id
            : (is_numeric($guideParam) ? (int) $guideParam : null);

        $rules = parent::rules();
        $rules['slug'] = [
            'required',
            'string',
            'max:200',
            'regex:/^[a-z0-9-]+$/',
            Rule::unique('product_guides', 'slug')->ignore($guideId),
        ];

        return $rules;
    }
}
