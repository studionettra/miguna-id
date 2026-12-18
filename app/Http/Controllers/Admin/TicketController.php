<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\TicketRepliedMail;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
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

        $query = SupportTicket::with(['user:id,name,email', 'order:id,order_number', 'product:id,title'])
            ->latest('last_replied_at');

        if ($status !== '') {
            $query->where('status', $status);
        }

        return Inertia::render('Admin/Tickets/Index', [
            'tickets' => $query->paginate(15)->withQueryString(),
            'filters' => ['status' => $status],
        ]);
    }

    public function show(SupportTicket $ticket): Response
    {
        $ticket->load(['user:id,name,email,phone', 'order:id,order_number', 'product:id,title,slug', 'replies.user:id,name,role']);

        return Inertia::render('Admin/Tickets/Show', [
            'ticket' => $ticket,
        ]);
    }

    public function reply(Request $request, SupportTicket $ticket): RedirectResponse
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

        return back()->with('success', 'Balasan staf berhasil dikirim dan notifikasi email telah dijadwalkan.');
    }

    public function updateStatus(Request $request, SupportTicket $ticket): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:open,answered,closed'],
        ]);

        $ticket->update(['status' => $validated['status']]);

        return back()->with('success', 'Status tiket berhasil diperbarui.');
    }
}
