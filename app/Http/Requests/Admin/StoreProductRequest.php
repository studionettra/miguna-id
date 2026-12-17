<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Admin\Concerns\ValidatesProductVariations;
use Illuminate\Foundation\Http\FormRequest;

class StoreProductRequest extends FormRequest
{
    use ValidatesProductVariations;

    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        return [
            'title' => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'description' => 'nullable|string',
            'meta_title' => 'nullable|string|max:255',
            'meta_description' => 'nullable|string|max:1000',
            'cover_image' => 'required|image|max:2048', // 2MB Max
            'gallery_images' => 'nullable|array|max:8',
            'gallery_images.*' => 'image|max:2048',
            'gallery_alts' => 'nullable|array|max:8',
            'gallery_alts.*' => 'nullable|string|max:255',
            'demo_url' => 'nullable|url|max:255',
            'preview_pdf' => 'nullable|file|mimes:pdf|max:10240',
            'code_snippet' => 'nullable|string|max:65535',
            'code_snippet_lang' => 'nullable|string|max:50',
            'is_active' => 'nullable|boolean',
            'is_featured' => 'nullable|boolean',
            'featured_order' => 'nullable|integer|min:1|max:9999',

            // Variations array (URL-only delivery)
            'variations' => 'required|array|min:1',
            'variations.*.name' => 'required|string|max:255',
            'variations.*.price' => 'required|numeric|min:0',
            'variations.*.delivery_type' => 'nullable|in:url',
            'variations.*.platform_type' => 'nullable|in:gdrive,gsheet,canva,webapp,other',
            'variations.*.access_strategy' => 'nullable|in:public_url,gdrive_restricted',
            'variations.*.requires_license_key' => 'nullable|boolean',
            'variations.*.max_activations' => 'nullable|integer|min:1|max:50',
            'variations.*.file_url' => 'required|url|max:2048',
        ];
    }
}
