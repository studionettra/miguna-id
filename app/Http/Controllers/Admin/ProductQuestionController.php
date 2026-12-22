<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\ProductQuestionAnsweredMail;
use App\Models\ProductQuestion;
use App\Services\AdminAnalyticsService;
use App\Services\AdminAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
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
            'questionStats' => app(AdminAnalyticsService::class)->questionModuleStats(),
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

        $question->loadMissing(['user', 'product']);
        if ($question->user && filled($question->user->email)) {
            Mail::to($question->user->email)->queue(new ProductQuestionAnsweredMail($question));
        }

        $auditService->recordAudit(
            'question.answer',
            $question,
            "Menjawab dan memublikasikan pertanyaan #{$question->id} pada produk #{$question->product_id}."
        );

        return back()->with('success', 'Jawaban berhasil disimpan dan pertanyaan dipublikasikan.');
    }

    public function togglePublish(ProductQuestion $question, AdminAuditService $auditService): RedirectResponse
    {
        $newStatus = ! $question->is_published;
        $question->update(['is_published' => $newStatus]);

        $auditService->recordAudit(
            'question.toggle_publish',
            $question,
            ($newStatus ? 'Memublikasikan' : 'Menyembunyikan')." pertanyaan #{$question->id} pada produk #{$question->product_id}.",
            ['is_published' => $newStatus]
        );

        return back()->with('success', 'Status publikasi pertanyaan diperbarui.');
    }

    public function destroy(ProductQuestion $question, AdminAuditService $auditService): RedirectResponse
    {
        $questionId = $question->id;
        $productId = $question->product_id;

        $auditService->recordAudit(
            'question.delete',
            $question,
            "Menghapus pertanyaan #{$questionId} pada produk #{$productId}.",
            ['product_id' => $productId]
        );

        $question->delete();

        return back()->with('success', 'Pertanyaan berhasil dihapus.');
    }
}
