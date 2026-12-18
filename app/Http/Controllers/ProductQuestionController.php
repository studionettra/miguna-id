<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductQuestion;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProductQuestionController extends Controller
{
    public function store(Request $request, Product $product): RedirectResponse
    {
        if (! $product->is_active) {
            abort(404);
        }

        $validated = $request->validate([
            'asker_name' => auth()->check() ? ['nullable', 'string', 'max:120'] : ['required', 'string', 'max:120'],
            'question' => ['required', 'string', 'min:8', 'max:1000'],
        ], [
            'question.min' => 'Pertanyaan minimal 8 karakter agar tim kami dapat membantu dengan tepat.',
        ]);

        ProductQuestion::create([
            'product_id' => $product->id,
            'user_id' => auth()->id(),
            'asker_name' => auth()->check() ? auth()->user()->name : trim((string) $validated['asker_name']),
            'question' => trim($validated['question']),
            'is_published' => false,
        ]);

        return back()->with('success', 'Pertanyaan Anda telah diterima dan akan tampil setelah dijawab oleh tim kami.');
    }
}
