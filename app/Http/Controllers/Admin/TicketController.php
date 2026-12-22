<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\TicketRepliedMail;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Services\AdminAnalyticsService;
use App\Services\AdminAuditService;
use App\Support\AdminOperationsPresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class TicketController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $this->queryString($request, 'status');
        $search = $this->queryString($request, 'search');

        $query = SupportTicket::with(['user:id,name,email', 'order:id,order_number', 'product:id,title'])
            ->latest('last_replied_at');

        if ($status !== '' && in_array($status, ['open', 'answered', 'closed'], true)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('ticket_number', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search): void {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        return Inertia::render('Admin/Tickets/Index', [
            'tickets' => $query->paginate(15)->withQueryString(),
            'slaStats' => app(AdminAnalyticsService::class)->ticketSlaStats(),
            'filters' => [
                'status' => $status,
                'search' => $search,
            ],
        ]);
    }

    public function show(SupportTicket $ticket): Response
    {
        $ticket->load(['user:id,name,email,phone', 'order:id,order_number', 'product:id,title,slug', 'replies.user:id,name,role']);

        return Inertia::render('Admin/Tickets/Show', [
            'ticket' => $ticket,
        ]);
    }

    public function reply(Request $request, SupportTicket $ticket, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'min:3', 'max:3000'],
        ]);

        $reply = SupportTicketReply::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => auth()->id(),
            'message' => trim($validated['message']),
            'is_staff' => true,
        ]);

        $ticket->update([
            'status' => 'answered',
            'last_replied_at' => now(),
        ]);

        $ticket->loadMissing('user');
        if ($ticket->user && filled($ticket->user->email)) {
            Mail::to($ticket->user->email)->queue(new TicketRepliedMail($ticket, $reply));
        }

        $auditService->recordAudit(
            'ticket.reply',
            $ticket,
            "Membalas tiket bantuan #{$ticket->ticket_number}.",
            ['ticket_number' => $ticket->ticket_number, 'reply_id' => $reply->id]
        );

        return back()->with('success', 'Balasan staf berhasil dikirim dan notifikasi email telah dijadwalkan.');
    }

    public function updateStatus(Request $request, SupportTicket $ticket, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:open,answered,closed'],
        ]);

        $previousStatus = $ticket->status;
        $ticket->update(['status' => $validated['status']]);

        $previousLabel = AdminOperationsPresenter::ticketStatusLabel($previousStatus);
        $currentLabel = AdminOperationsPresenter::ticketStatusLabel($validated['status']);

        $auditService->recordAudit(
            'ticket.status_update',
            $ticket,
            "Mengubah status tiket #{$ticket->ticket_number} dari {$previousLabel} menjadi {$currentLabel}.",
            [
                'ticket_number' => $ticket->ticket_number,
                'previous_status' => $previousStatus,
                'status' => $validated['status'],
            ]
        );

        return back()->with('success', 'Status tiket berhasil diperbarui.');
    }
}
