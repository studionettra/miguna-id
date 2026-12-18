<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Services\AdminAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Review::with(['product', 'user', 'orderItem.order'])->latest();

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

        $reviews = $query->paginate(15)->withQueryString();

        return Inertia::render('Admin/Reviews/Index', [
            'reviews' => $reviews,
            'filters' => [
                'search' => $search,
                'rating' => $rating !== null ? (string) $rating : '',
            ],
        ]);
    }

    public function toggleApproval(Review $review): RedirectResponse
    {
        $review->update([
            'is_approved' => ! $review->is_approved,
        ]);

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

    public function destroy(Review $review): RedirectResponse
    {
        $review->delete();

        return back()->with('success', 'Ulasan berhasil dihapus.');
    }
}
