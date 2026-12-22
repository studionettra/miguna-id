<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Services\AdminAnalyticsService;
use App\Services\AdminAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Review::with(['product:id,title,slug', 'user:id,name,email'])->latest();

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('customer_name', 'like', "%{$search}%")
                    ->orWhere('comment', 'like', "%{$search}%")
                    ->orWhereHas('product', function ($pq) use ($search) {
                        $pq->where('title', 'like', "%{$search}%");
                    });
            });
        }

        $rating = $this->queryInt($request, 'rating');
        if ($rating !== null) {
            $query->where('rating', $rating);
        }

        $status = $this->queryString($request, 'status');
        if ($status === 'pending') {
            $query->where('is_approved', false);
        } elseif ($status === 'approved') {
            $query->where('is_approved', true);
        }

        $reviews = $query->paginate(15)->withQueryString();

        return Inertia::render('Admin/Reviews/Index', [
            'reviews' => $reviews,
            'reviewStats' => app(AdminAnalyticsService::class)->reviewModuleStats(),
            'filters' => [
                'search' => $search,
                'rating' => $rating !== null ? (string) $rating : '',
                'status' => $status,
            ],
        ]);
    }

    public function toggleApproval(Review $review, AdminAuditService $auditService): RedirectResponse
    {
        $newStatus = ! $review->is_approved;
        $review->update([
            'is_approved' => $newStatus,
        ]);

        $auditService->recordAudit(
            'review.toggle_approval',
            $review,
            ($newStatus ? 'Menyetujui' : 'Menangguhkan')." ulasan #{$review->id} dari {$review->customer_name}.",
            ['is_approved' => $newStatus]
        );

        return back()->with('success', 'Status persetujuan ulasan berhasil diperbarui.');
    }

    public function reply(Request $request, Review $review, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'admin_reply' => ['nullable', 'string', 'max:2000'],
        ]);

        $replyText = trim((string) ($validated['admin_reply'] ?? ''));

        if ($replyText === '') {
            $review->update([
                'admin_reply' => null,
                'admin_replied_at' => null,
                'replied_by' => null,
            ]);

            $auditService->recordAudit(
                'review.reply_clear',
                $review,
                "Menghapus balasan admin pada ulasan #{$review->id}."
            );

            return back()->with('success', 'Balasan admin telah dihapus.');
        }

        $review->update([
            'admin_reply' => $replyText,
            'admin_replied_at' => now(),
            'replied_by' => auth()->id(),
        ]);

        $auditService->recordAudit(
            'review.reply',
            $review,
            "Membalas ulasan #{$review->id} dari {$review->customer_name}."
        );

        return back()->with('success', 'Balasan ulasan berhasil disimpan.');
    }

    public function destroy(Review $review, AdminAuditService $auditService): RedirectResponse
    {
        $reviewId = $review->id;
        $customerName = $review->customer_name;
        $productId = $review->product_id;

        $auditService->recordAudit(
            'review.delete',
            $review,
            "Menghapus ulasan #{$reviewId} dari {$customerName}.",
            ['product_id' => $productId, 'customer_name' => $customerName]
        );

        $review->delete();

        return back()->with('success', 'Ulasan berhasil dihapus.');
    }
}
