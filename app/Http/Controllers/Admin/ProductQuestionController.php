<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductQuestion;
use App\Services\AdminAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductQuestionController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $this->queryString($request, 'status');

        $query = ProductQuestion::with(['product:id,title,slug', 'answerer:id,name'])->latest();
        if ($status === 'unanswered') {
            $query->whereNull('answer');
        } elseif ($status === 'answered') {
            $query->whereNotNull('answer');
        }

        return Inertia::render('Admin/Questions/Index', [
            'questions' => $query->paginate(15)->withQueryString(),
            'filters' => ['status' => $status],
        ]);
    }

    public function answer(Request $request, ProductQuestion $question, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'answer' => ['required', 'string', 'max:2000'],
        ]);

        $question->update([
            'answer' => trim($validated['answer']),
            'answered_by' => auth()->id(),
            'answered_at' => now(),
            'is_published' => true,
        ]);

        $auditService->recordAudit(
            'question.answer',
            $question,
            "Menjawab dan memublikasikan pertanyaan #{$question->id} pada produk #{$question->product_id}."
        );

        return back()->with('success', 'Jawaban berhasil disimpan dan pertanyaan dipublikasikan.');
    }

    public function togglePublish(ProductQuestion $question): RedirectResponse
    {
        $question->update(['is_published' => ! $question->is_published]);

        return back()->with('success', 'Status publikasi pertanyaan diperbarui.');
    }

    public function destroy(ProductQuestion $question): RedirectResponse
    {
        $question->delete();

        return back()->with('success', 'Pertanyaan berhasil dihapus.');
    }
}
